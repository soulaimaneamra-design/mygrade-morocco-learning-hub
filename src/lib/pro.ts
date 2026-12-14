/**
 * MyGrade Pro network layer — Supabase `app_settings` / `calendar_events`,
 * `pro_requests`, `activation_codes` and `feedback`.
 *
 * Follows the existing `curriculum.ts` pattern: every read is wrapped so a
 * missing table, an offline device or a network error falls back to the
 * built-in defaults and never breaks the UI. Writes return honest results:
 * when the tables do not exist yet (schema is managed in Lovable, see
 * `docs/pro-schema.sql`) callers surface a "backend" notice instead of
 * pretending anything was saved.
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  BUILTIN_HOLIDAYS,
  DEFAULT_PRO_SETTINGS,
  canGrantProvisional,
  fingerprintProof,
  isActivationCodeFormat,
  normalizeActivationCode,
  normalizeRechargeCode,
  parseHolidayWindows,
  parseProSettings,
  provisionalUntil,
  validatePaymentProof,
  type HolidayWindow,
  type PaymentProof,
  type ProPlanId,
  type ProSettings,
} from "@/lib/pro-plans";

type RawRow = Record<string, unknown>;

async function fetchRawTable(table: string): Promise<RawRow[]> {
  const { data, error } = await (supabase as any).from(table).select("*");
  if (error) throw error;
  return (data ?? []) as RawRow[];
}

function rowValue(row: RawRow, ...keys: string[]): string {
  for (const key of keys) {
    const v = row[key];
    if (v !== undefined && v !== null && v !== "") return String(v);
  }
  return "";
}

export interface ProCatalog {
  settings: ProSettings;
  holidays: HolidayWindow[];
  /** True when settings/holidays came from Supabase (not the built-in fallback). */
  fromBackend: boolean;
}

/** Merge settings rows (column row and/or key-value rows) into one settings object. */
function mergeSettingsRows(rows: RawRow[]): ProSettings {
  const merged: RawRow = {};
  for (const row of rows) {
    const key = rowValue(row, "key", "name", "setting_key");
    const value = row["value"] ?? row["setting_value"];
    if (key && value !== undefined) merged[key] = value;
    else Object.assign(merged, row);
  }
  return parseProSettings(merged);
}

export async function fetchProCatalog(): Promise<ProCatalog> {
  let settings = DEFAULT_PRO_SETTINGS;
  let holidays = BUILTIN_HOLIDAYS;
  let fromBackend = false;

  try {
    const rows = await fetchRawTable("app_settings");
    if (rows.length) {
      settings = mergeSettingsRows(rows);
      fromBackend = true;
      const embedded = parseHolidayWindows(rows as unknown as RawRow[]);
      if (embedded.length) holidays = embedded;
    }
  } catch {
    // Table missing/offline: built-in defaults stay authoritative.
  }

  try {
    const events = await fetchRawTable("calendar_events");
    const parsed = parseHolidayWindows(events);
    if (parsed.length) {
      holidays = parsed;
      fromBackend = true;
    }
  } catch {
    // Keep built-in holidays.
  }

  return { settings, holidays, fromBackend };
}

export function useProCatalog() {
  return useQuery({
    queryKey: ["pro", "catalog"],
    queryFn: fetchProCatalog,
    staleTime: 1000 * 60 * 30,
    retry: false,
  });
}

/* ------------------------------------------------------------------ */
/* Payment requests (pro_requests)                                     */
/* ------------------------------------------------------------------ */

export interface ProRequestHistoryItem {
  id: string;
  status: string;
  provisionalGranted: boolean;
  createdAt: string | null;
}

export interface SubmitPaymentInput {
  planId: ProPlanId;
  proof: PaymentProof;
  /** Optional student note (phone used for the recharge, etc.). */
  note?: string;
}

export type SubmitPaymentResult =
  | { ok: true; provisionalUntil: string | null; requestId: string }
  | { ok: false; reason: "invalid" | "duplicate" | "backend" | "unavailable"; error: string };

const PROVISIONAL_DEVICE_KEY = "mygrade-pro-provisional-used";

/** Device-level marker: the one-time trial was already consumed on this phone. */
export function deviceTrialUsed(): boolean {
  try {
    return window.localStorage.getItem(PROVISIONAL_DEVICE_KEY) === "1";
  } catch {
    return false;
  }
}

export function markDeviceTrialUsed(): void {
  try {
    window.localStorage.setItem(PROVISIONAL_DEVICE_KEY, "1");
  } catch {
    // storage unavailable: server-side history still enforces one-time.
  }
}

async function currentUserId(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

/** This student's previous payment requests (empty when signed out / offline). */
export async function fetchMyProRequests(): Promise<ProRequestHistoryItem[]> {
  const userId = await currentUserId();
  if (!userId) return [];
  try {
    const { data, error } = await (supabase as any)
      .from("pro_requests")
      .select("id,status,provisional_granted,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return ((data ?? []) as RawRow[]).map((r) => ({
      id: String(r["id"]),
      status: String(r["status"] ?? "pending_review"),
      provisionalGranted: r["provisional_granted"] === true,
      createdAt: r["created_at"] ? String(r["created_at"]) : null,
    }));
  } catch {
    return [];
  }
}

/**
 * Submit a Moroccan payment proof for admin review.
 * Validates the 14-digit format, blocks duplicate codes/receipts via a
 * SHA-256 fingerprint, logs `pending_review`, and grants the strictly
 * one-time 24h provisional Pro (device + server history checked).
 */
export async function submitPaymentRequest(input: SubmitPaymentInput): Promise<SubmitPaymentResult> {
  const validation = validatePaymentProof(input.proof);
  if (!validation.ok) return { ok: false, reason: "invalid", error: validation.error };

  const fingerprint = await fingerprintProof(input.proof);
  const code = input.proof.kind === "code" ? normalizeRechargeCode(input.proof.code ?? "") : null;
  const userId = await currentUserId();

  try {
    // Duplicate guard: same code / receipt fingerprint already submitted.
    const { data: dupes, error: dupeError } = await (supabase as any)
      .from("pro_requests")
      .select("id")
      .eq("proof_fingerprint", fingerprint)
      .limit(1);
    if (dupeError) throw dupeError;
    if (dupes && dupes.length > 0) {
      return {
        ok: false,
        reason: "duplicate",
        error: "هذا الرمز أو الوصل سبق إرساله. لا يمكن إعادة استعمال نفس الدفع.",
      };
    }

    const history = userId ? await fetchMyProRequests() : [];
    const provisional =
      canGrantProvisional(history) && !deviceTrialUsed() ? provisionalUntil() : null;

    const { data, error } = await (supabase as any)
      .from("pro_requests")
      .insert({
        user_id: userId,
        plan_id: input.planId,
        operator: input.proof.operator,
        proof_kind: input.proof.kind,
        recharge_code: code,
        receipt_name: input.proof.receiptName ?? null,
        proof_fingerprint: fingerprint,
        status: "pending_review",
        provisional_granted: provisional !== null,
        provisional_until: provisional,
        note: input.note?.trim() ? input.note.trim().slice(0, 200) : null,
      })
      .select("id")
      .single();
    if (error) throw error;

    if (provisional) markDeviceTrialUsed();
    return { ok: true, provisionalUntil: provisional, requestId: String(data?.id ?? "") };
  } catch {
    return {
      ok: false,
      reason: "backend",
      error: "تعذّر إرسال الطلب إلى الخادم الآن. جرّب لاحقاً أو تواصل معنا من ملفك الشخصي.",
    };
  }
}

/* ------------------------------------------------------------------ */
/* Instant activation codes (activation_codes)                         */
/* ------------------------------------------------------------------ */

export type RedeemActivationResult =
  | { ok: true; days: number; planId: ProPlanId | null }
  | { ok: false; reason: "invalid" | "used" | "expired" | "backend"; error: string };

/**
 * Redeem a one-time activation code for immediate full unlock.
 * Uses the atomic `redeem_activation_code` RPC (see docs/pro-schema.sql) so
 * a code can never be spent twice; falls back to a guarded update when the
 * RPC is not deployed yet.
 */
export async function redeemActivationCode(rawCode: string): Promise<RedeemActivationResult> {
  if (!isActivationCodeFormat(rawCode)) {
    return { ok: false, reason: "invalid", error: "صيغة رمز التفعيل غير صحيحة." };
  }
  const code = normalizeActivationCode(rawCode);
  const userId = await currentUserId();

  try {
    const { data, error } = await (supabase as any).rpc("redeem_activation_code", {
      p_code: code,
      p_user_id: userId,
    });
    if (!error && data) {
      const row = Array.isArray(data) ? data[0] : data;
      const days = Number(row?.days ?? row?.duration_days ?? 0);
      if (days > 0) {
        return { ok: true, days, planId: (row?.plan_id as ProPlanId | undefined) ?? null };
      }
      const status = String(row?.status ?? "");
      if (status === "used") return { ok: false, reason: "used", error: "هذا الرمز استُعمل من قبل." };
      if (status === "expired") return { ok: false, reason: "expired", error: "انتهت صلاحية هذا الرمز." };
    }
  } catch {
    // RPC missing: fall through to the guarded update below.
  }

  try {
    const { data, error } = await (supabase as any)
      .from("activation_codes")
      .select("id,days,plan_id,status,expires_at")
      .eq("code", code)
      .maybeSingle();
    if (error) throw error;
    if (!data) return { ok: false, reason: "invalid", error: "رمز التفعيل غير موجود." };
    if (data.status === "used" || data.used_at)
      return { ok: false, reason: "used", error: "هذا الرمز استُعمل من قبل ولا يمكن إعادة استعماله." };
    if (data.expires_at && Date.parse(String(data.expires_at)) < Date.now())
      return { ok: false, reason: "expired", error: "انتهت صلاحية هذا الرمز." };

    const { data: updated, error: updateError } = await (supabase as any)
      .from("activation_codes")
      .update({ status: "used", used_at: new Date().toISOString(), used_by: userId })
      .eq("id", data.id)
      .eq("status", "unused")
      .select("id")
      .maybeSingle();
    if (updateError) throw updateError;
    if (!updated) return { ok: false, reason: "used", error: "هذا الرمز استُعمل للتو من قبل حساب آخر." };

    return { ok: true, days: Number(data.days ?? 30), planId: (data.plan_id as ProPlanId | undefined) ?? null };
  } catch {
    return {
      ok: false,
      reason: "backend",
      error: "تعذّر التحقق من الرمز على الخادم الآن. جرّب لاحقاً.",
    };
  }
}

/* ------------------------------------------------------------------ */
/* Student feedback (feedback table)                                   */
/* ------------------------------------------------------------------ */

export type FeedbackKind = "feedback" | "bug" | "idea";

export interface SubmitFeedbackInput {
  kind: FeedbackKind;
  message: string;
  rating?: number | null;
}

export async function submitFeedback(input: SubmitFeedbackInput): Promise<boolean> {
  const message = input.message.trim();
  if (message.length < 3) return false;
  const userId = await currentUserId();
  try {
    const { error } = await (supabase as any).from("feedback").insert({
      user_id: userId,
      kind: input.kind,
      message: message.slice(0, 2000),
      rating: input.rating ?? null,
      page: typeof window !== "undefined" ? window.location.pathname : null,
      user_agent: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 300) : null,
    });
    if (error) throw error;
    return true;
  } catch {
    return false;
  }
}

