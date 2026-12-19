/**
 * Admin Dashboard pure rules (no React, no network) — the single-owner
 * `/admin` console talks to Supabase through `src/lib/mygrade-admin.ts`;
 * everything decidable without the network lives here so it stays
 * unit-testable like `pro-plans.ts` / `gamification.ts`.
 */

import {
  BUILTIN_HOLIDAYS,
  DEFAULT_PRO_PLANS,
  clampDiscountPercent,
  type ProPlan,
  type ProPlanId,
} from "@/lib/pro-plans";

export type RawRow = Record<string, unknown>;

/** Form model used on the calendar event page (title / description / type / dates / allDay). */
export interface CalendarEventInput {
  title: string;
  description: string;
  type: "holiday" | "exam" | "other";
  startDate: string;
  endDate: string;
  allDay: boolean;
}

/** Form model for daily questions. */
export interface ContentQuestionInput {
  text: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  levelId?: string;
  streamId?: string;
}

export function rowStr(row: RawRow, ...keys: string[]): string {
  for (const key of keys) {
    const v = row[key];
    if (v !== undefined && v !== null && v !== "") return String(v);
  }
  return "";
}

export function rowNum(row: RawRow, ...keys: string[]): number | null {
  for (const key of keys) {
    const v = row[key];
    if (v === undefined || v === null || v === "") continue;
    const n = typeof v === "string" ? Number(v.replace(",", ".")) : Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

export function rowBool(row: RawRow, ...keys: string[]): boolean {
  for (const key of keys) {
    const v = row[key];
    if (typeof v === "boolean") return v;
    if (v !== undefined && v !== null && v !== "")
      return v === true || v === "true" || v === 1 || v === "1";
  }
  return false;
}

function asRecord(value: unknown): RawRow | null {
  if (!value) return null;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as RawRow)
        : null;
    } catch {
      return null;
    }
  }
  return typeof value === "object" && !Array.isArray(value) ? (value as RawRow) : null;
}

/** Unwrap a jsonb column that may be stored as an object or a JSON string. */
export function jsonRecord(row: RawRow, ...keys: string[]): RawRow {
  for (const key of keys) {
    const rec = asRecord(row[key]);
    if (rec) return rec;
  }
  return {};
}

/* ------------------------------------------------------------------ */
/* Activation codes                                                    */
/* ------------------------------------------------------------------ */

/** Days allowed when generating codes (matches the four Pro plans). */
export const ACTIVATION_DURATIONS = [7, 30, 90, 270] as const;
export type ActivationDuration = (typeof ACTIVATION_DURATIONS)[number];

/** Plan id that corresponds to a duration (7→exam-week, 30→monthly, …). */
export function planIdForDays(days: number): ProPlanId {
  const plan = DEFAULT_PRO_PLANS.find((p) => p.days === days);
  return plan
    ? plan.id
    : days <= 7
      ? "exam-week"
      : days <= 30
        ? "monthly"
        : days <= 90
          ? "term"
          : "academic-year";
}

/** Human-friendly code, e.g. `MG-AB3K-9XQP-42D7` (crypto randomness when available). */
export function generateActivationCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = (n: number): string => {
    let out = "";
    if (typeof crypto !== "undefined" && "getRandomValues" in crypto) {
      const buf = new Uint8Array(n);
      crypto.getRandomValues(buf);
      for (const b of buf) out += alphabet[b % alphabet.length];
    } else {
      for (let i = 0; i < n; i += 1)
        out += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return out;
  };
  return `MG-${pick(4)}-${pick(4)}-${pick(4)}`;
}

/** Generate `count` unique codes (retrying on the rare collision). */
export function generateActivationCodes(count: number): string[] {
  const safe = Math.max(1, Math.min(100, Math.trunc(count) || 1));
  const seen = new Set<string>();
  let guard = 0;
  while (seen.size < safe && guard < safe * 10 + 100) {
    guard += 1;
    seen.add(generateActivationCode());
  }
  return [...seen];
}

export interface GeneratedCodeRow {
  code: string;
  days: number;
  duration_days: number;
  plan_id: ProPlanId;
  status: "unused";
  created_by: string | null;
  expires_at: string | null;
}

/** Rows to insert into `activation_codes` for a single/bulk generation. */
export function buildActivationCodeRows(
  days: number,
  count: number,
  createdBy: string | null,
  expiresAt: string | null = null,
): GeneratedCodeRow[] {
  const safeDays = [7, 30, 90, 270].includes(days) ? days : 30;
  return generateActivationCodes(count).map((code) => ({
    code,
    days: safeDays,
    duration_days: safeDays,
    plan_id: planIdForDays(safeDays),
    status: "unused" as const,
    created_by: createdBy,
    expires_at: expiresAt,
  }));
}

/* ------------------------------------------------------------------ */
/* Pro approval expiry                                                 */
/* ------------------------------------------------------------------ */

/**
 * Full-duration Pro expiry for an approval: extends the student's current
 * Pro (when still active) by the plan days — mirrors the SQL RPC
 * `greatest(pro_expires_at, now()) + interval 'days'`.
 */
export function approveExpiryIso(
  planDays: number,
  currentExpiresAt: string | null,
  now: Date = new Date(),
): string {
  const days = Number.isFinite(planDays) && planDays > 0 ? Math.trunc(planDays) : 30;
  const current = currentExpiresAt ? Date.parse(currentExpiresAt) : NaN;
  const base = Number.isFinite(current) && current > now.getTime() ? current : now.getTime();
  return new Date(base + days * 24 * 60 * 60 * 1000).toISOString();
}

/** Days for a plan id from the live settings (falls back to built-in defaults). */
export function daysForPlanId(planId: string, plans: ProPlan[]): number {
  const fromSettings = plans.find((p) => p.id === planId);
  if (fromSettings) return fromSettings.days;
  return DEFAULT_PRO_PLANS.find((p) => p.id === planId)?.days ?? 30;
}

/* ------------------------------------------------------------------ */
/* App settings (Pricing & Settings tab)                               */
/* ------------------------------------------------------------------ */

export interface AdminSettings {
  /** Per-plan price/days keyed by plan id, e.g. `{ monthly: { price: 20, days: 30 } }`. */
  proPrices: Record<string, { price: number; days: number }>;
  /** Master switch for the holiday auto-discount. */
  holidayDiscountEnabled: boolean;
  /** Percent applied during active holidays (clamped 20–30). */
  holidayDiscountPercent: number;
  /** Payment destinations for Inwi / Orange / Maroc Telecom / Cash Plus / RIB. */
  paymentInfo: { inwi: string; orange: string; marocTelecom: string; cashPlus: string; rib: string };
  /** Free-tier ad slot copy/link. */
  adsConfig: { title: string; body: string; href: string };
  dailyImageQuota: number;
  /** Raw row id (the single settings row); null when no row exists yet. */
  rowId: string | number | null;
}

function paymentField(row: RawRow, paymentInfo: RawRow, ...keys: string[]): string {
  const fromJson = rowStr(paymentInfo, ...keys);
  if (fromJson) return fromJson;
  return rowStr(row, ...keys);
}

export function parseAdminSettings(row: RawRow | null, plans: ProPlan[]): AdminSettings {
  const proPrices: AdminSettings["proPrices"] = {};
  for (const plan of plans) proPrices[plan.id] = { price: plan.priceMad, days: plan.days };
  const base: AdminSettings = {
    proPrices,
    holidayDiscountEnabled: true,
    holidayDiscountPercent: 20,
    paymentInfo: { inwi: "", orange: "", marocTelecom: "", cashPlus: "", rib: "" },
    adsConfig: { title: "", body: "", href: "" },
    dailyImageQuota: 10,
    rowId: null,
  };
  if (!row) return base;

  const proPricesJson = jsonRecord(row, "pro_prices", "proPrices");
  const pricesSource: RawRow = { ...row, ...proPricesJson };
  for (const plan of plans) {
    const key = plan.id.replace(/-/g, "_");
    const nested = asRecord(proPricesJson[plan.id]) ?? asRecord(proPricesJson[key]);
    const price =
      rowNum(nested ?? {}, "price", "price_mad") ??
      rowNum(pricesSource, `plan_${key}_price`, `${key}_price`);
    const days =
      rowNum(nested ?? {}, "days", "duration_days") ??
      rowNum(pricesSource, `plan_${key}_days`, `${key}_days`);
    if (price !== null && price > 0) base.proPrices[plan.id] = { ...base.proPrices[plan.id], price };
    if (days !== null && days > 0)
      base.proPrices[plan.id] = { ...base.proPrices[plan.id], days: Math.trunc(days) };
  }

  const enabledRaw = row["holiday_discount_enabled"];
  base.holidayDiscountEnabled =
    enabledRaw === undefined || enabledRaw === null ? true : rowBool(row, "holiday_discount_enabled");

  const discount = rowNum(row, "holiday_discount_percent", "discount_percent", "holiday_discount");
  base.holidayDiscountPercent = clampDiscountPercent(discount ?? undefined);

  const paymentInfo = jsonRecord(row, "payment_info", "paymentInfo", "payment");
  base.paymentInfo = {
    inwi: paymentField(row, paymentInfo, "inwi", "inwi_phone", "payment_phone"),
    orange: paymentField(row, paymentInfo, "orange", "orange_phone"),
    marocTelecom: paymentField(row, paymentInfo, "maroc_telecom", "marocTelecom", "iam", "payment_phone"),
    cashPlus: paymentField(row, paymentInfo, "cash_plus", "cash_plus_ref", "cashPlus"),
    rib: paymentField(row, paymentInfo, "rib", "bank_rib", "bankRib"),
  };

  const ads = jsonRecord(row, "ads_config", "adsConfig", "ad_config");
  base.adsConfig = {
    title: rowStr(ads, "title") || rowStr(row, "ad_title"),
    body: rowStr(ads, "body", "text") || rowStr(row, "ad_body"),
    href: rowStr(ads, "href", "url") || rowStr(row, "ad_href"),
  };

  const quota = rowNum(row, "daily_image_quota", "image_quota", "quota");
  base.dailyImageQuota = quota !== null && quota > 0 ? Math.trunc(quota) : 10;

  const id = row["id"];
  base.rowId = typeof id === "string" || typeof id === "number" ? id : null;
  return base;
}

/**
 * Payload to persist. Writes BOTH the flat columns (read by
 * `parseProSettings`) and the jsonb containers (`pro_prices` /
 * `payment_info` / `ads_config`) so every reader sees the same values.
 */
export function buildSettingsUpdate(settings: AdminSettings, plans: ProPlan[]): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    holiday_discount_enabled: settings.holidayDiscountEnabled,
    holiday_discount_percent: clampDiscountPercent(settings.holidayDiscountPercent),
    payment_phone: settings.paymentInfo.inwi || settings.paymentInfo.marocTelecom || settings.paymentInfo.orange,
    cash_plus_ref: settings.paymentInfo.cashPlus,
    bank_rib: settings.paymentInfo.rib,
    payment_info: {
      inwi: settings.paymentInfo.inwi,
      orange: settings.paymentInfo.orange,
      maroc_telecom: settings.paymentInfo.marocTelecom,
      cash_plus: settings.paymentInfo.cashPlus,
      rib: settings.paymentInfo.rib,
      payment_phone: settings.paymentInfo.inwi,
    },
    ad_title: settings.adsConfig.title,
    ad_body: settings.adsConfig.body,
    ad_href: settings.adsConfig.href,
    ads_config: { title: settings.adsConfig.title, body: settings.adsConfig.body, href: settings.adsConfig.href },
    daily_image_quota: Math.max(0, Math.trunc(settings.dailyImageQuota) || 0),
    updated_at: new Date().toISOString(),
  };
  const proPrices: Record<string, { price: number; days: number }> = {};
  const plansJson: { id: string; price: number; days: number }[] = [];
  for (const plan of plans) {
    const entry = settings.proPrices[plan.id] ?? { price: plan.priceMad, days: plan.days };
    const price = Number.isFinite(entry.price) && entry.price > 0 ? entry.price : plan.priceMad;
    const days = Number.isFinite(entry.days) && entry.days > 0 ? Math.trunc(entry.days) : plan.days;
    const key = plan.id.replace(/-/g, "_");
    payload[`plan_${key}_price`] = price;
    payload[`plan_${key}_days`] = days;
    proPrices[plan.id] = { price, days };
    plansJson.push({ id: plan.id, price, days });
  }
  payload.pro_prices = proPrices;
  payload.plans = plansJson;
  payload.pricing = plansJson;
  return payload;
}

/* ------------------------------------------------------------------ */
/* Calendar (Moroccan holidays & exams)                                */
/* ------------------------------------------------------------------ */

export interface CalendarEventRow {
  id: string;
  name: string;
  start: string;
  end: string;
  discountPercent: number | null;
  isHoliday: boolean;
  kind: string;
}

/** Normalise a raw `calendar_events` row (name/title/date aliases). */
export function parseCalendarEvent(row: RawRow): CalendarEventRow | null {
  const id = rowStr(row, "id");
  const name = rowStr(row, "name", "title", "event_name").trim();
  const start = rowStr(row, "event_date", "start_date", "starts_on", "date", "start").slice(0, 10);
  if (!id || !name || !start || Number.isNaN(Date.parse(`${start}T00:00:00`))) return null;
  const endRaw = rowStr(row, "end_date", "ends_on", "end").slice(0, 10) || start;
  const end =
    !Number.isNaN(Date.parse(`${endRaw}T00:00:00`)) && Date.parse(endRaw) >= Date.parse(start)
      ? endRaw
      : start;
  const discount = rowNum(row, "discount_percent", "discount");
  return {
    id,
    name,
    start,
    end,
    discountPercent: discount === null ? null : clampDiscountPercent(discount),
    isHoliday: row["is_holiday"] === undefined ? true : rowBool(row, "is_holiday"),
    kind: rowStr(row, "kind", "event_type", "type") || (row["is_holiday"] === false ? "exam" : "holiday"),
  };
}

/** Payload for insert/update, writing every alias column the setup SQL defines. */
export function buildCalendarPayload(input: {
  name: string;
  start: string;
  end: string;
  discountPercent: number | null;
  isHoliday: boolean;
  kind?: string;
}): Record<string, unknown> {
  const start = input.start.slice(0, 10);
  const endRaw = (input.end || start).slice(0, 10);
  const end = endRaw >= start ? endRaw : start;
  const discount =
    input.discountPercent === null || input.discountPercent === undefined
      ? null
      : clampDiscountPercent(input.discountPercent);
  return {
    name: input.name.trim(),
    title: input.name.trim(),
    event_name: input.name.trim(),
    event_date: start,
    start_date: start,
    starts_on: start,
    date: start,
    start,
    end_date: end,
    ends_on: end,
    end,
    discount_percent: discount,
    is_holiday: input.isHoliday,
    kind: input.kind ?? (input.isHoliday ? "holiday" : "exam"),
    updated_at: new Date().toISOString(),
  };
}

/** Official Moroccan Ministry holidays to seed (fixed Gregorian dates). */
export const MOROCCAN_MINISTRY_HOLIDAYS: {
  name: string;
  start: string;
  end: string;
  discountPercent: number;
}[] = [
  { name: "رأس السنة الميلادية", start: "2026-01-01", end: "2026-01-01", discountPercent: 20 },
  { name: "تقديم وثيقة الاستقلال", start: "2026-01-11", end: "2026-01-11", discountPercent: 20 },
  { name: "رأس السنة الأمازيغية", start: "2026-01-14", end: "2026-01-14", discountPercent: 20 },
  { name: "عيد العرش", start: "2026-07-30", end: "2026-07-30", discountPercent: 20 },
  { name: "ثورة الملك والشعب", start: "2026-08-20", end: "2026-08-20", discountPercent: 20 },
  { name: "عيد الشباب", start: "2026-08-21", end: "2026-08-21", discountPercent: 20 },
  { name: "ذكرى مولاي الحسن الثاني", start: "2026-09-09", end: "2026-09-09", discountPercent: 20 },
  { name: "المسيرة الخضراء", start: "2026-11-06", end: "2026-11-06", discountPercent: 20 },
  { name: "عيد الاستقلال", start: "2026-11-18", end: "2026-11-18", discountPercent: 20 },
  { name: "عطلة نهاية السنة", start: "2026-12-24", end: "2026-12-31", discountPercent: 30 },
];

/**
 * Seed rows not already present (matched on name+start, case-insensitive).
 * Islamic holidays (Eid al-Fitr/Adha, Islamic New Year, Mawlid) move yearly,
 * so they are deliberately left for the admin to add from the calendar form.
 */
export function missingMinistryHolidays(
  existing: { name: string; start: string }[],
): { name: string; start: string; end: string; discountPercent: number }[] {
  const have = new Set(existing.map((e) => `${e.name.trim().toLowerCase()}|${e.start.slice(0, 10)}`));
  return MOROCCAN_MINISTRY_HOLIDAYS.filter((h) => !have.has(`${h.name.trim().toLowerCase()}|${h.start}`));
}

/** Built-in fallback list (used to pre-fill the seed button label). */
export const OFFICIAL_HOLIDAY_SEED = BUILTIN_HOLIDAYS;

/* ------------------------------------------------------------------ */
/* Content (lessons / exams / questions)                               */
/* ------------------------------------------------------------------ */

export type ContentKind = "lessons" | "exams" | "questions";

export interface ContentFormValues {
  title: string;
  subject: string;
  levelId: string;
  streamId: string;
  detail: string;
  description: string;
  position: number;
  isPublished: boolean;
  question?: string;
  expression?: string;
  options?: string[];
  correctIndex?: number;
  explanation?: string;
  examType?: string;
  year?: string;
}

/** Payload for `lessons`/`exams`, writing the main column + its aliases. */
export function buildLessonExamPayload(
  kind: "lessons" | "exams",
  v: ContentFormValues,
): Record<string, unknown> {
  const title = v.title.trim();
  const subject = v.subject.trim() || "مادة";
  const payload: Record<string, unknown> = {
    title,
    name: title,
    subject,
    subject_name: subject,
    matiere: subject,
    detail: v.detail.trim(),
    description: v.description.trim(),
    note: v.description.trim(),
    level_id: v.levelId || null,
    level: v.levelId || null,
    niveau: v.levelId || null,
    stream_id: v.streamId || null,
    stream: v.streamId || null,
    position: Number.isFinite(v.position) ? Math.trunc(v.position) : 0,
    is_published: v.isPublished,
    updated_at: new Date().toISOString(),
  };
  if (kind === "exams") {
    payload.exam_type = (v.examType ?? "").trim() || null;
    payload.type = (v.examType ?? "").trim() || null;
    const year = Number(v.year);
    payload.year = v.year && Number.isFinite(year) ? Math.trunc(year) : null;
  }
  return payload;
}

/** Payload for `questions` (daily-question bank). */
export function buildQuestionPayload(v: ContentFormValues): Record<string, unknown> {
  const options = (v.options ?? []).map((o) => o.trim()).filter(Boolean);
  const correctIndex = Math.min(
    Math.max(0, Math.trunc(v.correctIndex ?? 0) || 0),
    Math.max(0, options.length - 1),
  );
  return {
    question: (v.question ?? v.title).trim(),
    expression: (v.expression ?? "").trim() || null,
    subject: v.subject.trim() || null,
    subject_name: v.subject.trim() || null,
    level_id: v.levelId || null,
    level: v.levelId || null,
    niveau: v.levelId || null,
    stream_id: v.streamId || null,
    stream: v.streamId || null,
    options,
    correct_index: correctIndex,
    explanation: (v.explanation ?? "").trim() || null,
    is_published: v.isPublished,
    position: Number.isFinite(v.position) ? Math.trunc(v.position) : 0,
    updated_at: new Date().toISOString(),
  };
}

/** Validate a content form before it touches Supabase. Returns an error string or null. */
export function validateContentValues(kind: ContentKind, v: ContentFormValues): string | null {
  if (kind === "questions") {
    if (!v.question?.trim() && !v.title.trim()) return "اكتب نص السؤال أولاً.";
    const options = (v.options ?? []).map((o) => o.trim());
    if (options.length < 2) return "أضف خيارين على الأقل للسؤال.";
    if (options.some((o) => !o)) return "املأ جميع خيارات الإجابة أو احذف الفارغة.";
    const ci = v.correctIndex ?? 0;
    if (!Number.isInteger(ci) || ci < 0 || ci >= options.length)
      return "حدّد الإجابة الصحيحة برقم خيار موجود.";
    return null;
  }
  if (!v.title.trim()) return "أضف عنواناً أولاً.";
  return null;
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

export type FeedbackStatus = "open" | "resolved";

export interface FeedbackRow {
  id: string;
  userId: string | null;
  kind: string;
  message: string;
  rating: number | null;
  page: string | null;
  status: FeedbackStatus;
  resolvedAt: string | null;
  createdAt: string | null;
}

export function parseFeedbackRow(row: RawRow): FeedbackRow | null {
  const id = rowStr(row, "id");
  if (!id) return null;
  const statusRaw = rowStr(row, "status").toLowerCase();
  const resolvedAt = rowStr(row, "resolved_at") || null;
  return {
    id,
    userId: rowStr(row, "user_id") || null,
    kind: rowStr(row, "kind") || "feedback",
    message: rowStr(row, "message"),
    rating: rowNum(row, "rating"),
    page: rowStr(row, "page") || null,
    status: statusRaw === "resolved" || resolvedAt ? "resolved" : "open",
    resolvedAt,
    createdAt: rowStr(row, "created_at") || null,
  };
}

