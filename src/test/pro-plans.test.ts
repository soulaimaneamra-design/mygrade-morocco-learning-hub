import { describe, expect, it } from "vitest";
import {
  DEFAULT_PRO_PLANS,
  BUILTIN_HOLIDAYS,
  activeHoliday,
  activeHolidayDiscount,
  canGrantProvisional,
  clampDiscountPercent,
  countdownTo,
  discountedPrice,
  fingerprintProof,
  formatMad,
  isActivationCodeFormat,
  isValidRechargeCode,
  normalizeActivationCode,
  normalizeRechargeCode,
  parseHolidayWindows,
  parseProSettings,
  pricePlans,
  provisionalUntil,
  validatePaymentProof,
} from "@/lib/pro-plans";

describe("default Pro plans", () => {
  it("ships the four required plans with MAD prices and durations", () => {
    expect(DEFAULT_PRO_PLANS).toHaveLength(4);
    expect(DEFAULT_PRO_PLANS.map((p) => [p.id, p.priceMad, p.days])).toEqual([
      ["exam-week", 10, 7],
      ["monthly", 20, 30],
      ["term", 50, 90],
      ["academic-year", 100, 270],
    ]);
  });
});

describe("app_settings parsing", () => {
  it("falls back to defaults for null/empty rows", () => {
    expect(parseProSettings(null).plans).toEqual(DEFAULT_PRO_PLANS);
    expect(parseProSettings({}).plans).toEqual(DEFAULT_PRO_PLANS);
  });

  it("applies column-style editable prices and clamps the discount", () => {
    const settings = parseProSettings({
      plan_monthly_price: 25,
      plan_monthly_days: 31,
      holiday_discount_percent: 50,
      payment_phone: "+212600000000",
      bank_rib: "007810000000120000045678",
    });
    const monthly = settings.plans.find((p) => p.id === "monthly");
    expect(monthly?.priceMad).toBe(25);
    expect(monthly?.days).toBe(31);
    expect(settings.holidayDiscountPercent).toBe(30);
    expect(settings.paymentPhone).toBe("+212600000000");
    expect(settings.bankRib).toContain("007810");
  });

  it("applies JSON plan overrides and ad slot settings", () => {
    const settings = parseProSettings({
      plans: [{ id: "exam-week", price: 12, days: 7 }],
      ad_title: "عرض",
      ad_href: "https://example.ma",
    });
    expect(settings.plans[0]?.priceMad).toBe(12);
    expect(settings.adSlot?.href).toBe("https://example.ma");
  });

  it("clamps discounts into the 20-30 range", () => {
    expect(clampDiscountPercent(5)).toBe(20);
    expect(clampDiscountPercent(25)).toBe(25);
    expect(clampDiscountPercent(99)).toBe(30);
    expect(clampDiscountPercent("x")).toBe(20);
  });
});

describe("Moroccan holidays & discounts", () => {
  it("detects an active holiday and prices plans with strikethrough originals", () => {
    const windows = [{ name: "عيد الفطر", start: "2026-03-20", end: "2026-03-22", discountPercent: 30 }];
    const settings = parseProSettings({ holiday_discount_percent: 20 });
    const now = new Date("2026-03-21T10:00:00");
    const discount = activeHolidayDiscount(windows, settings, now);
    expect(discount?.holiday.name).toBe("عيد الفطر");
    expect(discount?.percent).toBe(30);

    const priced = pricePlans(DEFAULT_PRO_PLANS, discount);
    expect(priced[0]).toMatchObject({ effectivePriceMad: 7, originalPriceMad: 10, discountPercent: 30 });
    expect(priced[3]?.effectivePriceMad).toBe(70);
  });

  it("returns no discount outside holiday windows and builds a countdown", () => {
    const now = new Date("2026-06-15T12:00:00");
    expect(activeHoliday(BUILTIN_HOLIDAYS, now)).toBeNull();
    expect(activeHolidayDiscount(BUILTIN_HOLIDAYS, parseProSettings(null), now)).toBeNull();

    const cd = countdownTo("2026-06-17T12:00:00", now);
    expect(cd).toMatchObject({ days: 2, hours: 0, minutes: 0 });
    expect(countdownTo("2026-01-01T00:00:00", now).totalMs).toBe(0);
  });

  it("parses calendar_events rows and drops invalid ones", () => {
    const windows = parseHolidayWindows([
      { title: "رأس السنة الأمازيغية", date: "2026-01-14", discount_percent: 40 },
      { title: "", date: "2026-01-01" },
      { name: "Broken", start_date: "not-a-date" },
    ]);
    expect(windows).toHaveLength(1);
    expect(windows[0]).toMatchObject({ name: "رأس السنة الأمازيغية", discountPercent: 30 });
  });

  it("rounds discounted prices to whole dirhams (min 1)", () => {
    expect(discountedPrice(10, 20)).toBe(8);
    expect(discountedPrice(50, 30)).toBe(35);
    expect(discountedPrice(1, 30)).toBe(1);
    expect(formatMad(8)).toBe("8 درهم");
  });
});

describe("Moroccan payment proof validation", () => {
  it("accepts exactly 14 digits (tolerating spaces/dashes)", () => {
    expect(isValidRechargeCode("12345678901234")).toBe(true);
    expect(isValidRechargeCode("1234 5678 9012 34")).toBe(true);
    expect(isValidRechargeCode("1234-5678-9012-34")).toBe(true);
    expect(isValidRechargeCode("1234567890123")).toBe(false);
    expect(isValidRechargeCode("123456789012345")).toBe(false);
    expect(normalizeRechargeCode("12 34-56")).toBe("123456");
  });

  it("validates code and screenshot proofs", () => {
    expect(validatePaymentProof({ kind: "code", operator: "inwi", code: "12345678901234" })).toEqual({ ok: true });
    expect(validatePaymentProof({ kind: "code", operator: "inwi", code: "123" }).ok).toBe(false);
    expect(validatePaymentProof({ kind: "screenshot", operator: "orange", receiptName: "sms.png" })).toEqual({ ok: true });
    expect(validatePaymentProof({ kind: "screenshot", operator: "orange", receiptName: " " }).ok).toBe(false);
  });

  it("fingerprints the same proof deterministically (duplicate guard)", async () => {
    const a = await fingerprintProof({ kind: "code", operator: "inwi", code: "1234 5678 9012 34" });
    const b = await fingerprintProof({ kind: "code", operator: "orange", code: "12345678901234" });
    expect(a).toBe(b);
    expect(a.length).toBeGreaterThan(8);
  });
});

describe("one-time provisional trial", () => {
  it("is granted only when the student never used it and was never rejected/approved", () => {
    expect(canGrantProvisional([])).toBe(true);
    expect(canGrantProvisional([{ status: "pending_review", provisionalGranted: false }])).toBe(true);
    expect(canGrantProvisional([{ status: "pending_review", provisionalGranted: true }])).toBe(false);
    expect(canGrantProvisional([{ status: "rejected" }])).toBe(false);
    expect(canGrantProvisional([{ status: "approved" }])).toBe(false);
  });

  it("expires exactly 24 hours later", () => {
    const now = new Date("2026-01-01T12:00:00.000Z");
    expect(provisionalUntil(now)).toBe("2026-01-02T12:00:00.000Z");
  });
});

describe("activation codes", () => {
  it("normalises case/spaces/dashes and checks format", () => {
    expect(normalizeActivationCode(" mg-12ab-cd ")).toBe("MG12ABCD");
    expect(isActivationCodeFormat("MG-12AB-CD34")).toBe(true);
    expect(isActivationCodeFormat("ab!")).toBe(false);
    expect(isActivationCodeFormat("12345")).toBe(false);
  });
});

