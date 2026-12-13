import { describe, expect, it } from "vitest";
import {
  dailyImageQuotaStatus,
  dailyImageQuotaUsed,
  isDailyQuotaExceeded,
  recordDailyImage,
  remainingDailyImageQuota,
} from "@/lib/quota";

const KEY_PREFIX = "mygrade-image-quota";

function clearStorage(): void {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith(KEY_PREFIX)) localStorage.removeItem(key);
  }
}

describe("daily image quota", () => {
  beforeEach(() => {
    clearStorage();
  });

  afterEach(() => {
    clearStorage();
  });

  it("starts at zero with full remaining quota", () => {
    const status = dailyImageQuotaStatus(5, "2026-01-07");
    expect(status.used).toBe(0);
    expect(status.remaining).toBe(5);
    expect(status.exceeded).toBe(false);
  });

  it("records images until the limit, then blocks", () => {
    expect(recordDailyImage(2, "2026-01-07")).toBe(true);
    expect(recordDailyImage(2, "2026-01-07")).toBe(true);
    expect(recordDailyImage(2, "2026-01-07")).toBe(false);

    expect(dailyImageQuotaUsed("2026-01-07")).toBe(2);
    expect(remainingDailyImageQuota(2, "2026-01-07")).toBe(0);
    expect(isDailyQuotaExceeded(2, "2026-01-07")).toBe(true);

    const status = dailyImageQuotaStatus(2, "2026-01-07");
    expect(status.used).toBe(2);
    expect(status.remaining).toBe(0);
    expect(status.exceeded).toBe(true);
    expect(status.record()).toBe(false);
  });

  it("keeps quotas separate per calendar date", () => {
    recordDailyImage(5, "2026-01-07");
    expect(dailyImageQuotaUsed("2026-01-07")).toBe(1);
    expect(dailyImageQuotaUsed("2026-01-08")).toBe(0);
    expect(isDailyQuotaExceeded(1, "2026-01-08")).toBe(false);
  });

  it("treats a missing/invalid stored value as zero", () => {
    localStorage.setItem(`${KEY_PREFIX}-2026-01-07`, "not-a-number");
    expect(dailyImageQuotaUsed("2026-01-07")).toBe(0);
    expect(recordDailyImage(1, "2026-01-07")).toBe(true);
    expect(dailyImageQuotaUsed("2026-01-07")).toBe(1);
  });
});
