/**
 * Admin Dashboard data layer — every Supabase call behind `/admin`.
 *
 * Follows the `pro.ts` pattern: raw `(supabase as any)` reads so tables that
 * only exist after `supabase_full_setup.sql` is run don't break TypeScript,
 * and honest errors (Arabic messages) instead of silent fake success.
 * All writes expect the `public.is_admin()` RLS policies from the setup SQL.
 *
 * Order of writes matters for approvals: the student's `profiles` Pro grant
 * is applied FIRST (idempotent), then the request status flips — so a
 * student is never marked approved without Pro, and a failed second step
 * can simply be retried.
 */

import { supabase } from "@/integrations/supabase/client";
import {
  buildActivationCodeRows,
  buildCalendarPayload,
  buildLessonExamPayload,
  buildQuestionPayload,
  buildSettingsUpdate,
  daysForPlanId,
  missingMinistryHolidays,
  parseAdminSettings,
  parseCalendarEvent,
  parseFeedbackRow,
  rowNum,
  rowStr,
  type AdminSettings,
  type CalendarEventRow,
  type ContentFormValues,
  type ContentKind,
  type FeedbackRow,
  type RawRow,
} from "@/lib/admin-dashboard";
import { parseProSettings, type ProPlan } from "@/lib/pro-plans";

// Re-export types for consumers
export type { ContentKind };


const db = supabase as any;

export async function currentAdminId(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

function errMsg(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  if (/column .* does not exist|schema cache|Could not find the/i.test(msg))
    return "جدول/عمود غير موجود بعد في Supabase — شغّل supabase_full_setup.sql محدّثاً أولاً.";
  if (/permission|row-level security|violates/i.test(msg))
    return "رفض الخادم العملية (RLS). تأكد أن حسابك هو المدير الوحيد (soulaimaneamra@gmail.com) وأن is_admin = true.";
  return "تعذّرت العملية على الخادم الآن. حاول مرة أخرى.";
}

/* ------------------------------------------------------------------ */
/* Subscriptions: pro_requests + activation_codes                      */
/* ------------------------------------------------------------------ */

export interface ProRequestRow {
  id: string;
  userId: string | null;
  planId: string;
  operator: string;
  proofKind: string;
  rechargeCode: string | null;
  receiptName: string | null;
  receiptPath: string | null;
  status: string;
  provisionalGranted: boolean;
  provisionalUntil: string | null;
  note: string | null;
  createdAt: string | null;
  reviewedAt: string | null;
}

export function parseProRequestRow(row: RawRow): ProRequestRow | null {
  const id = rowStr(row, "id");
  if (!id) return null;
  return {
    id,
    userId: rowStr(row, "user_id") || null,
    planId: rowStr(row, "plan_id", "plan") || "monthly",
    operator: rowStr(row, "operator") || "other",
    proofKind: rowStr(row, "proof_kind", "proof_type") || "code",
    rechargeCode: rowStr(row, "recharge_code") || null,
    receiptName: rowStr(row, "receipt_name") || null,
    receiptPath: rowStr(row, "receipt_path") || null,
    status: rowStr(row, "status") || "pending_review",
    provisionalGranted: row["provisional_granted"] === true,
    provisionalUntil: rowStr(row, "provisional_until") || null,
    note: rowStr(row, "note") || null,
    createdAt: rowStr(row, "created_at") || null,
    reviewedAt: rowStr(row, "reviewed_at") || null,
  };
}

/** All pro_requests, pending_review first then newest first. */
export async function fetchProRequests(): Promise<ProRequestRow[]> {
  const { data, error } = await db.from("pro_requests").select("*");
  if (error) throw new Error(errMsg(error));
  const rows = ((data ?? []) as RawRow[])
    .map(parseProRequestRow)
    .filter((r): r is ProRequestRow => r !== null);
  const rank = (s: string) => (s === "pending_review" ? 0 : s === "approved" ? 1 : 2);
  rows.sort((a, b) => {
    const byStatus = rank(a.status) - rank(b.status);
    if (byStatus !== 0) return byStatus;
    return String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
  });
  return rows;
}

/** Student display info for a batch of user ids (admin-only RLS allows reads). */
export async function fetchStudentLabels(userIds: string[]): Promise<Record<string, string>> {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (!ids.length) return {};
  try {
    const { data, error } = await db.from("profiles").select("id,email,full_name").in("id", ids);
    if (error) return {};
    const out: Record<string, string> = {};
    for (const row of (data ?? []) as RawRow[]) {
      const id = rowStr(row, "id");
      if (id) out[id] = rowStr(row, "full_name") || rowStr(row, "email") || id.slice(0, 8);
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * Signed URL for a receipt screenshot in the private `receipts` bucket.
 * Screenshot proofs submitted from the app carry only the file name today,
 * so this returns null (the admin then verifies the recharge code / note)
 * until uploads store a `receipt_path` — never a fake/broken link.
 */
export async function fetchReceiptUrl(receiptPath: string | null): Promise<string | null> {
  if (!receiptPath) return null;
  try {
    const { data, error } = await db.storage.from("receipts").createSignedUrl(receiptPath, 3600);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl as string;
  } catch {
    return null;
  }
}

/** Current profile Pro state (used to extend, not reset, on approval). */
async function fetchProfilePro(userId: string): Promise<{ isPro: boolean; proExpiresAt: string | null }> {
  const { data, error } = await db.from("profiles").select("is_pro,pro_expires_at").eq("id", userId).maybeSingle();
  if (error) throw new Error(errMsg(error));
  return {
    isPro: data?.is_pro === true,
    proExpiresAt: data?.pro_expires_at ? String(data.pro_expires_at) : null,
  };
}

/** Expiry after adding `days` on top of a still-active Pro (mirrors the RPC). */
function extendedExpiryIso(days: number, currentExpiresAt: string | null): string {
  const now = Date.now();
  const current = currentExpiresAt ? Date.parse(currentExpiresAt) : NaN;
  const base = Number.isFinite(current) && current > now ? current : now;
  return new Date(base + days * 86400000).toISOString();
}

export interface ApproveResult {
  /** Exact expiry written to profiles.pro_expires_at (shown to the admin). */
  expiresAt: string;
  days: number;
}

/**
 * "Approve Full Duration": grants the plan's FULL days on the student's
 * profile (`is_pro = true`, `pro_expires_at = now/current + days`), then
 * marks the request approved. Profile first → never approved without Pro.
 */
export async function approveProRequest(
  request: ProRequestRow,
  plans: ProPlan[],
): Promise<ApproveResult> {
  if (!request.userId) throw new Error("هذا الطلب بلا حساب مرتبط — لا يمكن تفعيل Pro له.");
  const days = daysForPlanId(request.planId, plans);
  const profile = await fetchProfilePro(request.userId);
  const expiresAt = extendedExpiryIso(days, profile.proExpiresAt);

  const { error: profileError } = await db
    .from("profiles")
    .update({ is_pro: true, pro_expires_at: expiresAt })
    .eq("id", request.userId);
  if (profileError) throw new Error(errMsg(profileError));

  const { error: requestError } = await db
    .from("pro_requests")
    .update({ status: "approved", reviewed_at: new Date().toISOString(), reviewed_by: await currentAdminId() })
    .eq("id", request.id);
  if (requestError) throw new Error(errMsg(requestError));
  return { expiresAt, days };
}

/**
 * "Reject & Revoke Pro": marks the request rejected AND revokes the
 * student's Pro (`is_pro = false`, expiry unchanged for audit). Request
 * first here, so a student keeps Pro only if the revoke also succeeds —
 * on failure the admin sees the error and can retry safely.
 */
export async function rejectProRequest(request: ProRequestRow): Promise<void> {
  const { error: requestError } = await db
    .from("pro_requests")
    .update({ status: "rejected", reviewed_at: new Date().toISOString(), reviewed_by: await currentAdminId() })
    .eq("id", request.id);
  if (requestError) throw new Error(errMsg(requestError));

  if (request.userId) {
    const { error: profileError } = await db
      .from("profiles")
      .update({ is_pro: false })
      .eq("id", request.userId);
    if (profileError) throw new Error(errMsg(profileError));
  }
}

export interface ActivationCodeRow {
  id: string;
  code: string;
  days: number;
  planId: string | null;
  status: string;
  usedBy: string | null;
  usedAt: string | null;
  expiresAt: string | null;
  createdAt: string | null;
}

export function parseActivationCodeRow(row: RawRow): ActivationCodeRow | null {
  const id = rowStr(row, "id");
  const code = rowStr(row, "code");
  if (!id || !code) return null;
  return {
    id,
    code,
    days: rowNum(row, "days", "duration_days") ?? 30,
    planId: rowStr(row, "plan_id") || null,
    status: rowStr(row, "status") || "unused",
    usedBy: rowStr(row, "used_by") || null,
    usedAt: rowStr(row, "used_at") || null,
    expiresAt: rowStr(row, "expires_at") || null,
    createdAt: rowStr(row, "created_at") || null,
  };
}

/** Most recent activation codes (newest first). */
export async function fetchActivationCodes(limit = 100): Promise<ActivationCodeRow[]> {
  const { data, error } = await db
    .from("activation_codes")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(errMsg(error));
  return ((data ?? []) as RawRow[])
    .map(parseActivationCodeRow)
    .filter((r): r is ActivationCodeRow => r !== null);
}

/**
 * Generate single/bulk codes. Retries once with fresh codes on a unique
 * collision so a bulk batch never fails because of one taken code.
 * Returns the codes actually inserted (for the 1-click copy list).
 */
export async function generateActivationCodesDb(
  days: number,
  count: number,
  expiresAt: string | null = null,
): Promise<string[]> {
  const adminId = await currentAdminId();
  let rows = buildActivationCodeRows(days, count, adminId, expiresAt);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const { data, error } = await db.from("activation_codes").insert(rows).select("code");
    if (!error) return ((data ?? []) as RawRow[]).map((r) => rowStr(r, "code")).filter(Boolean);
    if (attempt === 0 && /duplicate|unique/i.test(error.message ?? "")) {
      rows = buildActivationCodeRows(days, count, adminId, expiresAt);
      continue;
    }
    throw new Error(errMsg(error));
  }
  throw new Error("تعذّر إنشاء الرموز. حاول مرة أخرى.");
}

/** Delete an unused code (used codes are kept for audit). */
export async function deleteActivationCode(id: string): Promise<void> {
  const { error } = await db.from("activation_codes").delete().eq("id", id).eq("status", "unused");
  if (error) throw new Error(errMsg(error));
}

/* ------------------------------------------------------------------ */
/* Pricing & settings (app_settings)                                   */
/* ------------------------------------------------------------------ */

/**
 * Load the single settings row, parsed against the live plans on the
 * student side (`parseProSettings`). The returned `plans` let approvals
 * grant the CURRENT configured durations, not stale defaults.
 */
export async function fetchAdminSettings(): Promise<{ settings: AdminSettings; plans: ProPlan[] }> {
  const { data, error } = await db
    .from("app_settings")
    .select("*")
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(errMsg(error));
  const row = (data ?? null) as RawRow | null;
  const plans = parseProSettings(row).plans;
  return { settings: parseAdminSettings(row, plans), plans };
}

/**
 * Persist settings. Updates the known row when present; otherwise inserts
 * the first row (the setup SQL also seeds one). Writes flat columns AND
 * jsonb containers — see `buildSettingsUpdate`.
 */
export async function saveAdminSettings(settings: AdminSettings, plans: ProPlan[]): Promise<void> {
  const payload = buildSettingsUpdate(settings, plans);
  if (settings.rowId !== null && settings.rowId !== undefined) {
    const { error } = await db.from("app_settings").update(payload).eq("id", settings.rowId);
    if (error) throw new Error(errMsg(error));
    return;
  }
  const { data, error } = await db.from("app_settings").insert(payload).select("id").limit(1);
  if (error) throw new Error(errMsg(error));
  if (!data?.length) throw new Error("تعذّر حفظ الإعدادات على الخادم.");
}

/* ------------------------------------------------------------------ */
/* Calendar (calendar_events)                                          */
/* ------------------------------------------------------------------ */

export async function fetchCalendarEvents(): Promise<CalendarEventRow[]> {
  const { data, error } = await db.from("calendar_events").select("*");
  if (error) throw new Error(errMsg(error));
  const rows = ((data ?? []) as RawRow[])
    .map(parseCalendarEvent)
    .filter((r): r is CalendarEventRow => r !== null);
  rows.sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
  return rows;
}

export async function createCalendarEvent(input: {
  name: string;
  start: string;
  end: string;
  discountPercent: number | null;
  isHoliday: boolean;
}): Promise<void> {
  const { error } = await db.from("calendar_events").insert(buildCalendarPayload(input));
  if (error) throw new Error(errMsg(error));
}

export async function updateCalendarEvent(
  id: string,
  input: { name: string; start: string; end: string; discountPercent: number | null; isHoliday: boolean },
): Promise<void> {
  const { error } = await db.from("calendar_events").update(buildCalendarPayload(input)).eq("id", id);
  if (error) throw new Error(errMsg(error));
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  const { error } = await db.from("calendar_events").delete().eq("id", id);
  if (error) throw new Error(errMsg(error));
}

/**
 * 1-click seed of the official Moroccan Ministry holidays. Idempotent:
 * events already present (same name+start) are skipped, so re-clicking
 * never duplicates. Returns how many rows were inserted.
 */
export async function seedMinistryHolidays(): Promise<number> {
  const existing = await fetchCalendarEvents();
  const missing = missingMinistryHolidays(existing);
  if (!missing.length) return 0;
  const rows = missing.map((h) =>
    buildCalendarPayload({ name: h.name, start: h.start, end: h.end, discountPercent: h.discountPercent, isHoliday: true }),
  );
  const { error } = await db.from("calendar_events").insert(rows);
  if (error) throw new Error(errMsg(error));
  return rows.length;
}

/* ------------------------------------------------------------------ */
/* Content (lessons / exams / questions)                               */
/* ------------------------------------------------------------------ */

export interface ContentRow {
  id: string;
  title: string;
  subject: string;
  levelId: string;
  streamId: string;
  detail: string;
  description: string;
  position: number;
  isPublished: boolean;
  examType: string;
  year: string;
  /** questions only */
  expression: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function parseContentRow(row: RawRow): ContentRow | null {
  const id = rowStr(row, "id");
  if (!id) return null;
  const rawOptions = row["options"];
  const options = Array.isArray(rawOptions)
    ? rawOptions.map((o) => String(o))
    : typeof rawOptions === "string" && rawOptions
      ? [rawOptions]
      : [];
  return {
    id,
    title: rowStr(row, "title", "name", "question") || "بدون عنوان",
    subject: rowStr(row, "subject", "subject_name", "matiere") || "مادة",
    levelId: rowStr(row, "level_id", "level", "niveau"),
    streamId: rowStr(row, "stream_id", "stream"),
    detail: rowStr(row, "detail", "note"),
    description: rowStr(row, "description", "detail", "note"),
    position: rowNum(row, "position") ?? 0,
    isPublished: row["is_published"] === undefined ? true : row["is_published"] === true,
    examType: rowStr(row, "exam_type", "type"),
    year: rowStr(row, "year"),
    expression: rowStr(row, "expression"),
    options,
    correctIndex: rowNum(row, "correct_index") ?? 0,
    explanation: rowStr(row, "explanation"),
  };
}

export function contentValuesFromRow(kind: ContentKind, row: ContentRow): ContentFormValues {
  return {
    title: kind === "questions" ? "" : row.title,
    subject: row.subject,
    levelId: row.levelId,
    streamId: row.streamId,
    detail: row.detail,
    description: row.description,
    position: row.position,
    isPublished: row.isPublished,
    question: kind === "questions" ? row.title : undefined,
    expression: row.expression,
    options: row.options.length ? [...row.options] : ["", ""],
    correctIndex: row.correctIndex,
    explanation: row.explanation,
    examType: row.examType,
    year: row.year,
  };
}

export async function fetchContent(kind: ContentKind): Promise<ContentRow[]> {
  const { data, error } = await db.from(kind).select("*").order("position", { ascending: true });
  if (error) throw new Error(errMsg(error));
  const rows = ((data ?? []) as RawRow[])
    .map(parseContentRow)
    .filter((r): r is ContentRow => r !== null);
  return rows;
}

export async function createContent(kind: ContentKind, values: ContentFormValues): Promise<void> {
  const adminId = await currentAdminId();
  const payload =
    kind === "questions"
      ? { ...buildQuestionPayload(values), created_by: adminId }
      : { ...buildLessonExamPayload(kind, values), created_by: adminId };
  const { error } = await db.from(kind).insert(payload);
  if (error) throw new Error(errMsg(error));
}

export async function updateContent(kind: ContentKind, id: string, values: ContentFormValues): Promise<void> {
  const payload =
    kind === "questions" ? buildQuestionPayload(values) : buildLessonExamPayload(kind, values);
  const { error } = await db.from(kind).update(payload).eq("id", id);
  if (error) throw new Error(errMsg(error));
}

export async function deleteContent(kind: ContentKind, id: string): Promise<void> {
  const { error } = await db.from(kind).delete().eq("id", id);
  if (error) throw new Error(errMsg(error));
}

/* ------------------------------------------------------------------ */
/* Calendar                                                               */
/* ------------------------------------------------------------------ */

export async function saveCalendarEvent(form: import("@/lib/admin-dashboard").CalendarEventInput, editingId?: string): Promise<void> {
  const payload: Record<string, unknown> = {
    name: form.title,
    start: form.startDate,
    end: form.endDate ?? form.startDate,
    discountPercent: form.type === "holiday" ? 20 : null,
    isHoliday: form.type === "holiday",
    kind: form.type,
  };
  if (editingId !== undefined) {
    return updateCalendarEvent(editingId, payload);
  }
  return createCalendarEvent(payload);
}

/* ------------------------------------------------------------------ */
/* Content (lessons / exams / questions)                               */
/* ------------------------------------------------------------------ */

export async function fetchContentForLevel(levelId: string, kind: ContentKind): Promise<ContentRow[]> {
  const { data, error } = await db.from(kind).select("*").order("position", { ascending: true });
  if (error) throw new Error(errMsg(error));
  const rows = ((data ?? []) as RawRow[])
    .map(parseContentRow)
    .filter((r): r is ContentRow => r !== null);
  return rows.filter((r) => r.levelId === levelId);
}

export async function saveLesson(values: { subject: string; topic: string; body: string }, editingId?: string): Promise<void> {
  const payload: ContentFormValues = {
    title: values.topic,
    subject: values.subject,
    detail: values.body,
    description: values.body,
    position: 0,
    isPublished: true,
  };
  if (editingId !== undefined) {
    return updateContent("lessons", editingId, payload);
  }
  return createContent("lessons", payload);
}

export async function saveExam(values: { subject: string; title: string; body: string }, editingId?: string): Promise<void> {
  const payload: ContentFormValues = {
    title: values.title,
    subject: values.subject,
    detail: values.body,
    description: values.body,
    position: 0,
    isPublished: true,
  };
  if (editingId !== undefined) {
    return updateContent("exams", editingId, payload);
  }
  return createContent("exams", payload);
}

export async function saveQuestion(values: ContentQuestionInput, editingId?: string): Promise<void> {
  const payload: ContentFormValues = {
    title: values.text,
    subject: values.options?.[0] ? values.options[0] : "",
    levelId: values.levelId ?? "",
    streamId: values.streamId ?? "",
    detail: values.explanation,
    description: values.explanation,
    question: values.text,
    options: values.options,
    correctIndex: values.answerIndex,
    explanation: values.explanation,
    position: 0,
    isPublished: true,
  };
  if (editingId !== undefined) {
    return updateContent("questions", editingId, payload);
  }
  return createContent("questions", payload);
}

export async function deleteContentRow(kind: ContentKind, id: string): Promise<void> {
  return deleteContent(kind, id);
}

/* ------------------------------------------------------------------ */
/* Feedback                                                               */
/* ------------------------------------------------------------------ */

export async function fetchFeedback(): Promise<FeedbackRow[]> {
  const { data, error } = await db.from("feedback").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(errMsg(error));
  return ((data ?? []) as RawRow[])
    .map(parseFeedbackRow)
    .filter((r): r is FeedbackRow => r !== null);
}

/** Mark resolved (status + resolved_at/by). Falls back gracefully pre-migration. */
export async function resolveFeedback(id: string): Promise<void> {
  const adminId = await currentAdminId();
  const { error } = await db
    .from("feedback")
    .update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: adminId })
    .eq("id", id);
  if (error) throw new Error(errMsg(error));
}

/** Re-open a resolved message. */
export async function reopenFeedback(id: string): Promise<void> {
  const { error } = await db
    .from("feedback")
    .update({ status: "open", resolved_at: null, resolved_by: null })
    .eq("id", id);
  if (error) throw new Error(errMsg(error));
}
