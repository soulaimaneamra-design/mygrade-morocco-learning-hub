import { describe, expect, it } from "vitest";
import {
  ACTIVATION_DURATIONS,
  MOROCCAN_MINISTRY_HOLIDAYS,
  approveExpiryIso,
  buildCalendarPayload,
  buildSettingsUpdate,
  missingMinistryHolidays,
  parseAdminSettings,
  parseCalendarEvent,
  parseFeedbackRow,
} from "@/lib/admin-dashboard";
import { DEFAULT_PRO_PLANS } from "@/lib/pro-plans";

describe("admin-dashboard pure rules", () => {
  it("activation durations are exactly 7/30/90/270", () => {
    expect([...ACTIVATION_DURATIONS]).toEqual([7, 30, 90, 270]);
  });

  it("approveExpiryIso extends from the later of now/existing expiry", () => {
    const now = new Date("2026-09-01T00:00:00Z");
    const base = approveExpiryIso(null, 30, now);
    expect(base.startsWith("2026-10-01")).toBe(true);

    const future = approveExpiryIso("2026-12-31T00:00:00Z", 30, now);
    expect(future.startsWith("2027-01-30")).toBe(true);
  });

  it("parseAdminSettings reads flat columns + jsonb, falls back to defaults", () => {
    const empty = parseAdminSettings(null);
    expect(empty.proPrices.week.price).toBe(DEFAULT_PRO_PLANS[0].priceMad);
    expect(empty.holidayDiscountPercent).toBeGreaterThanOrEqual(20);
    expect(empty.holidayDiscountPercent).toBeLessThanOrEqual(30);

    const parsed = parseAdminSettings({
      pro_price_week_mad: 25,
      pro_prices: { month: { price: 59, days: 30 } },
      holiday_discount_enabled: false,
      pro_holiday_discount_percent: 99,
      payment_info: { inwi: "0600000000" },
      ads_config: { ad_url: "https://example.com" },
    });
    expect(parsed.proPrices.week.price).toBe(25);
    expect(parsed.proPrices.month.price).toBe(59);
    expect(parsed.holidayDiscountEnabled).toBe(false);
    expect(parsed.holidayDiscountPercent).toBe(30); // clamped
    expect(parsed.paymentInfo.inwi).toBe("0600000000");
    expect(parsed.adsConfig.adUrl).toBe("https://example.com");
  });

  it("buildSettingsUpdate writes flat columns AND jsonb containers", () => {
    const settings = parseAdminSettings({
      payment_info: { inwi: "0611111111", rib: "RIB123" },
      ads_config: { ad_text: "Promo" },
    });
    const update = buildSettingsUpdate(settings, DEFAULT_PRO_PLANS);
    expect(update.pro_prices).toBeDefined();
    expect(update.payment_info.inwi).toBe("0611111111");
    expect(update.ads_config.ad_text).toBe("Promo");
    expect(typeof update.pro_price_week_mad).toBe("number");
    expect(typeof update.holiday_discount_enabled).toBe("boolean");
  });

  it("ministry holidays: 10 fixed 2026 Gregorian entries, missing-detection is idempotent", () => {
    expect(MOROCCAN_MINISTRY_HOLIDAYS).toHaveLength(10);
    const asEvents = MOROCCAN_MINISTRY_HOLIDAYS.map((h, i) => ({
      id: `h${i}`,
      title: h.title,
      description: h.description,
      type: h.type,
      startDate: h.startDate,
      endDate: h.endDate,
      allDay: true,
    }));
    expect(missingMinistryHolidays(asEvents)).toHaveLength(0);
    expect(missingMinistryHolidays([])).toHaveLength(10);
  });

  it("calendar payload builder trims and defaults; parser is alias-tolerant", () => {
    const payload = buildCalendarPayload({
      title: " عطلة ",
      description: "",
      type: "holiday",
      startDate: "2026-01-01",
      endDate: "",
      allDay: true,
    });
    expect(payload.title).toBe("عطلة");
    expect(payload.start_date).toBe("2026-01-01");

    const parsed = parseCalendarEvent({
      id: "x",
      title: "عطلة رأس السنة",
      kind: "holiday",
      start_date: "2026-01-01",
      end_date: null,
    });
    expect(parsed.type).toBe("holiday");
    expect(parsed.startDate).toBe("2026-01-01");
  });

  it("feedback parser defaults status to open", () => {
    const row = parseFeedbackRow({ id: "f1", message: "رائع", created_at: "2026-09-01T00:00:00Z" });
    expect(row.status).toBe("open");
    expect(row.message).toBe("رائع");
  });
});