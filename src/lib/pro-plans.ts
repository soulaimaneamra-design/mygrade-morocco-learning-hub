/**
 * MyGrade Pro rules: pricing plans, Moroccan holiday auto-discounts,
 * recharge-code validation and the one-time provisional trial.
 *
 * Pure functions (no React, no storage, no network) so every rule stays
 * unit-testable, like `gamification.ts` / `grades.ts`. Settings coming from
 * Supabase `app_settings` are merged over the built-in defaults here; the
 * network layer lives in `src/lib/pro.ts`.
 */

export type ProPlanId = "exam-week" | "monthly" | "term" | "academic-year";

export interface ProPlan {
  id: ProPlanId;
  /** Arabic plan name shown to students. */
  nameAr: string;
  /** Price in Moroccan dirhams (MAD). */
  priceMad: number;
  /** Access length in days, granted on approval / code redemption. */
  days: number;
  /** Highlight the full academic year as the best value. */
  popular?: boolean;
}

/** Built-in defaults — used whenever `app_settings` is unreachable or incomplete. */
export const DEFAULT_PRO_PLANS: ProPlan[] = [
  { id: "exam-week", nameAr: "باقة أسبوع الامتحان", priceMad: 10, days: 7 },
  { id: "monthly", nameAr: "الباقة الشهرية", priceMad: 20, days: 30 },
  { id: "term", nameAr: "باقة الدورة والامتحانات", priceMad: 50, days: 90 },
  { id: "academic-year", nameAr: "باقة السنة الدراسية", priceMad: 100, days: 270, popular: true },
];

export const PRO_PLAN_IDS: ProPlanId[] = DEFAULT_PRO_PLANS.map((p) => p.id);

/** Holiday discounts are clamped to this range (never 0%, never more than 30%). */
export const DISCOUNT_MIN_PERCENT = 20;
export const DISCOUNT_MAX_PERCENT = 30;

/** Strictly one-time provisional access granted while a payment awaits review. */
export const PROVISIONAL_TRIAL_DAYS = 1;

/** Moroccan mobile-recharge codes are exactly 14 digits. */
export const RECHARGE_CODE_DIGITS = 14;

export interface ProSettings {
  plans: ProPlan[];
  /** Payment destination shown to students, e.g. the recharge number / RIB. */
  paymentPhone: string;
  cashPlusRef: string;
  bankRib: string;
  /** Discount percent applied during an active holiday (clamped 20–30). */
  holidayDiscountPercent: number;
  /** Non-intrusive ad slot copy/link for the free tier (from `app_settings`). */
  adSlot: { title: string; body: string; href: string } | null;
}

export const DEFAULT_PRO_SETTINGS: ProSettings = {
  plans: DEFAULT_PRO_PLANS,
  paymentPhone: "",
  cashPlusRef: "",
  bankRib: "",
  holidayDiscountPercent: DISCOUNT_MIN_PERCENT,
  adSlot: null,
};

function toPositiveNumber(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value.replace(",", ".")) : Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function toInt(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

/** Clamp any configured discount into the allowed 20-30% holiday range. */
export function clampDiscountPercent(value: unknown): number {
  const n = toInt(value);
  if (n === null) return DISCOUNT_MIN_PERCENT;
  return Math.min(DISCOUNT_MAX_PERCENT, Math.max(DISCOUNT_MIN_PERCENT, n));
}

/** First present value among `keys` on a raw row (bracket access for index-signature rows). */
function firstValue(row: Record<string, unknown>, ...keys: string[]): unknown {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

/** Parse a raw app_settings row (key/value or column style) over the defaults. */
export function parseProSettings(row: Record<string, unknown> | null | undefined): ProSettings {
  if (!row) return DEFAULT_PRO_SETTINGS;

  const rawPlans = firstValue(row, "plans", "pro_plans", "pricing") as
    | Record<string, unknown>[]
    | null
    | undefined;
  const byId = new Map<string, Record<string, unknown>>();
  if (Array.isArray(rawPlans)) {
    for (const p of rawPlans) {
      const id = String(firstValue(p, "id", "plan_id") ?? "");
      if (id) byId.set(id, p);
    }
  }

  const plans = DEFAULT_PRO_PLANS.map((def) => {
    const p = byId.get(def.id);
    const key = def.id.replace(/-/g, "_");
    const colPrice = row[`plan_${key}_price`] ?? row[`${key}_price`];
    const colDays = row[`plan_${key}_days`] ?? row[`${key}_days`];
    const price =
      toPositiveNumber(firstValue(p ?? {}, "price", "price_mad") ?? colPrice) ?? def.priceMad;
    const days =
      toPositiveNumber(firstValue(p ?? {}, "days", "duration_days") ?? colDays) ?? def.days;
    const rawName = firstValue(p ?? {}, "name_ar");
    const nameAr = typeof rawName === "string" && rawName.trim() ? rawName.trim() : def.nameAr;
    return { ...def, nameAr, priceMad: Math.round(price * 100) / 100, days: Math.trunc(days) };
  });

  const adTitle = String(firstValue(row, "ad_title", "ads_title") ?? "");
  const adHref = String(firstValue(row, "ad_href", "ad_url", "ads_url") ?? "");
  const adSlot = adTitle || adHref
    ? {
        title: adTitle || "إعلان",
        body: String(firstValue(row, "ad_body", "ad_text") ?? ""),
        href: adHref,
      }
    : null;

  return {
    plans,
    paymentPhone: String(firstValue(row, "payment_phone", "recharge_phone", "pro_payment_phone") ?? ""),
    cashPlusRef: String(firstValue(row, "cash_plus_ref", "cashplus_ref") ?? ""),
    bankRib: String(firstValue(row, "bank_rib", "rib") ?? ""),
    holidayDiscountPercent: clampDiscountPercent(
      firstValue(row, "holiday_discount_percent", "discount_percent", "holiday_discount"),
    ),
    adSlot,
  };
}

/* ------------------------------------------------------------------ */
/* Moroccan holidays & auto-discount                                   */
/* ------------------------------------------------------------------ */

export interface HolidayWindow {
  /** Holiday/event name in Arabic, e.g. "عيد الفطر". */
  name: string;
  /** ISO date (yyyy-mm-dd) the celebration starts. */
  start: string;
  /** ISO date (yyyy-mm-dd) it ends (inclusive). */
  end: string;
  /** Discount percent to apply while active (clamped 20–30). */
  discountPercent?: number;
}

/**
 * Built-in Moroccan public-holiday windows used when `calendar_events` /
 * `app_settings` provide nothing. Islamic holidays move yearly; these are
 * the fixed Gregorian ones plus the usual school-holiday discount windows.
 * Admins override everything from Supabase.
 */
export const BUILTIN_HOLIDAYS: HolidayWindow[] = [
  { name: "رأس السنة الميلادية", start: "2026-01-01", end: "2026-01-01", discountPercent: 20 },
  { name: "عيد الاستقلال", start: "2026-11-18", end: "2026-11-18", discountPercent: 20 },
  { name: "عيد العرش", start: "2026-07-30", end: "2026-07-30", discountPercent: 20 },
  { name: "ثورة الملك والشعب", start: "2026-08-20", end: "2026-08-20", discountPercent: 20 },
  { name: "عيد الشباب", start: "2026-08-21", end: "2026-08-21", discountPercent: 20 },
  { name: "المسيرة الخضراء", start: "2026-11-06", end: "2026-11-06", discountPercent: 20 },
  { name: "عطلة نهاية السنة", start: "2026-12-24", end: "2026-12-31", discountPercent: 30 },
  { name: "عطلة الربيع", start: "2026-04-04", end: "2026-04-12", discountPercent: 20 },
  { name: "الدخول المدرسي", start: "2026-09-01", end: "2026-09-07", discountPercent: 20 },
];

function dayTime(isoDate: string): number {
  const t = Date.parse(`${isoDate.slice(0, 10)}T00:00:00`);
  return Number.isFinite(t) ? t : NaN;
}

/** Normalise raw `calendar_events` rows into holiday windows (invalid rows dropped). */
export function parseHolidayWindows(rows: Record<string, unknown>[] | null | undefined): HolidayWindow[] {
  if (!rows) return [];
  const out: HolidayWindow[] = [];
  for (const row of rows) {
    const name = String(firstValue(row, "name", "title", "event_name") ?? "").trim();
    const start = String(firstValue(row, "start_date", "starts_on", "date", "start") ?? "").slice(0, 10);
    const endRaw = String(firstValue(row, "end_date", "ends_on", "end") ?? start).slice(0, 10);
    if (!name || !start || Number.isNaN(dayTime(start))) continue;
    const end = Number.isNaN(dayTime(endRaw)) || dayTime(endRaw) < dayTime(start) ? start : endRaw;
    const discount = firstValue(row, "discount_percent", "discount");
    out.push({
      name,
      start,
      end,
      ...(discount !== undefined ? { discountPercent: clampDiscountPercent(discount) } : {}),
    });
  }
  return out;
}


/** The holiday active on `now` (inclusive start/end days), or null. */
export function activeHoliday(windows: HolidayWindow[], now: Date = new Date()): HolidayWindow | null {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return (
    windows.find((w) => {
      const s = dayTime(w.start);
      const e = dayTime(w.end);
      return Number.isFinite(s) && Number.isFinite(e) && t >= s && t <= e;
    }) ?? null
  );
}

/** Next upcoming holiday after `now`, or null when none is known. */
export function nextHoliday(windows: HolidayWindow[], now: Date = new Date()): HolidayWindow | null {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return (
    windows.filter((w) => dayTime(w.start) > t).sort((a, b) => dayTime(a.start) - dayTime(b.start))[0] ?? null
  );
}

/** Countdown parts until a target datetime ({days,hours,...} all ≥ 0). */
export function countdownTo(targetIso: string, now: Date = new Date()) {
  const target = Date.parse(targetIso);
  const diff = Number.isFinite(target) ? Math.max(0, target - now.getTime()) : 0;
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    totalMs: diff,
  };
}

export interface HolidayDiscount {
  holiday: HolidayWindow;
  /** Percent actually applied (from the window, else the settings default, clamped). */
  percent: number;
  /** ISO datetime when the discount window ends. */
  endsAt: string;
}

/** Resolve the currently active discount, or null outside every holiday window. */
export function activeHolidayDiscount(
  windows: HolidayWindow[],
  settings: ProSettings,
  now: Date = new Date(),
): HolidayDiscount | null {
  const holiday = activeHoliday(windows, now);
  if (!holiday) return null;
  return {
    holiday,
    percent: clampDiscountPercent(holiday.discountPercent ?? settings.holidayDiscountPercent),
    endsAt: `${holiday.end}T23:59:59`,
  };
}

/** Price after a percentage discount, rounded to the nearest dirham (min 1 MAD). */
export function discountedPrice(priceMad: number, percent: number): number {
  if (!Number.isFinite(priceMad) || priceMad <= 0) return 0;
  const p = Math.min(100, Math.max(0, percent));
  return Math.max(1, Math.round(priceMad * (1 - p / 100)));
}

export interface PricedPlan extends ProPlan {
  /** Price the student pays today (after any holiday discount). */
  effectivePriceMad: number;
  /** Original price when a discount applies, else null. */
  originalPriceMad: number | null;
  discountPercent: number;
}

export function pricePlans(plans: ProPlan[], discount: HolidayDiscount | null): PricedPlan[] {
  return plans.map((plan) => {
    if (!discount) {
      return { ...plan, effectivePriceMad: plan.priceMad, originalPriceMad: null, discountPercent: 0 };
    }
    return {
      ...plan,
      effectivePriceMad: discountedPrice(plan.priceMad, discount.percent),
      originalPriceMad: plan.priceMad,
      discountPercent: discount.percent,
    };
  });
}

/** "8 دراهم" style label (dirhams), trimmed of trailing .0 */
export function formatMad(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  return `${Number.isInteger(rounded) ? rounded : rounded.toLocaleString("fr-MA")} درهم`;
}


/* ------------------------------------------------------------------ */
/* Moroccan payment codes                                              */
/* ------------------------------------------------------------------ */

export type RechargeOperator = "inwi" | "orange" | "maroc-telecom" | "cash-plus" | "bank-rib" | "other";

export const RECHARGE_OPERATORS: { id: RechargeOperator; label: string }[] = [
  { id: "inwi", label: "تعبئة Inwi" },
  { id: "orange", label: "تعبئة Orange" },
  { id: "maroc-telecom", label: "تعبئة Maroc Telecom" },
  { id: "cash-plus", label: "Cash Plus" },
  { id: "bank-rib", label: "تحويل بنكي (RIB)" },
];

/** Keep digits only (students often paste codes with spaces/dashes). */
export function normalizeRechargeCode(raw: string): string {
  return raw.replace(/\D+/g, "");
}

/** A Moroccan recharge code is valid only as exactly 14 digits. */
export function isValidRechargeCode(raw: string): boolean {
  return new RegExp(`^\\d{${RECHARGE_CODE_DIGITS}}$`).test(normalizeRechargeCode(raw));
}

export type PaymentProofKind = "code" | "screenshot";

export interface PaymentProof {
  kind: PaymentProofKind;
  operator: RechargeOperator;
  /** Normalised 14-digit code (kind === "code"). */
  code?: string;
  /** Uploaded receipt/SMS screenshot file name (kind === "screenshot"). */
  receiptName?: string;
}

/** Validate a payment proof before it ever reaches Supabase. */
export function validatePaymentProof(proof: PaymentProof): { ok: true } | { ok: false; error: string } {
  if (proof.kind === "code") {
    if (!proof.code || !isValidRechargeCode(proof.code)) {
      return { ok: false, error: `رمز التعبئة يجب أن يكون ${RECHARGE_CODE_DIGITS} رقماً بالضبط.` };
    }
    return { ok: true };
  }
  if (!proof.receiptName?.trim()) {
    return { ok: false, error: "أرفق لقطة شاشة لوصل الدفع أو رسالة SMS." };
  }
  return { ok: true };
}

/** SHA-256 hex fingerprint — used to block duplicate codes/receipts server-side. */
export async function fingerprintProof(proof: PaymentProof): Promise<string> {
  const material =
    proof.kind === "code"
      ? `code:${normalizeRechargeCode(proof.code ?? "")}`
      : `receipt:${proof.receiptName?.trim().toLowerCase() ?? ""}`;
  if (typeof crypto !== "undefined" && "subtle" in crypto) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(material));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let hash = 0x811c9dc5;
  for (let i = 0; i < material.length; i += 1) {
    hash ^= material.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv:${(hash >>> 0).toString(16)}`;
}

/* ------------------------------------------------------------------ */
/* One-time provisional trial                                          */
/* ------------------------------------------------------------------ */

/**
 * The provisional 24h trial is strictly one-time per user/device:
 * eligible only when the user has never had a provisional *or* rejected
 * payment request (rejected ones must not be retried for a free day).
 */
export function canGrantProvisional(
  history: { status: string; provisionalGranted?: boolean | null }[],
): boolean {
  return !history.some(
    (r) => r.provisionalGranted === true || r.status === "rejected" || r.status === "approved",
  );
}

/** ISO expiry for a provisional grant starting now. */
export function provisionalUntil(now: Date = new Date(), days: number = PROVISIONAL_TRIAL_DAYS): string {
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
}

/** Normalise an activation code: trim, uppercase, strip spaces/dashes. */
export function normalizeActivationCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[\s-]+/g, "");
}

export function isActivationCodeFormat(raw: string): boolean {
  return /^[A-Z0-9]{6,32}$/.test(normalizeActivationCode(raw));
}

/* ------------------------------------------------------------------ */
/* Admin plan catalog (built from live settings when available)        */
/* ------------------------------------------------------------------ */

import type { AdminSettings } from "@/lib/admin-dashboard";

/**
 * Build the plan catalog shown in the admin console (and passed to the
 * pricing/subscription tabs). Plan overrides come from `settings.proPrices`;
 * unknown plans and defaults are kept.
 */
export function buildProPlansCatalog(settings: AdminSettings | null, now: Date = new Date()): ProPlan[] {
  void now;
  const overrides = settings?.proPrices ?? {};
  return DEFAULT_PRO_PLANS.map((plan) => {
    const override = overrides[plan.id];
    if (!override) return plan;
    return {
      ...plan,
      priceMad: Number.isFinite(override.price) && override.price > 0 ? override.price : plan.priceMad,
      days: Number.isFinite(override.days) && override.days > 0 ? Math.trunc(override.days) : plan.days,
    };
  });
}
