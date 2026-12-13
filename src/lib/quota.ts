/** Daily camera / image-analysis quota for the AI assistant.
 *
 * Usage is counted per calendar date in localStorage on this device only
 * (nothing is sent to a server). The limit comes from `app_settings`
 * (`daily_image_quota`) via `useAppSettings()`, falling back to 10 when the
 * table is unreachable — matching the built-in curriculum settings fallback.
 */

import { useAppSettings } from "@/lib/curriculum";
import { useCallback, useState } from "react";

export interface DailyImageQuota {
  limit: number;
  used: number;
  remaining: number;
  exceeded: boolean;
  /** Record one image analysis. Returns false when the quota is already exceeded. */
  record: () => boolean;
}

const STORAGE_KEY = "mygrade-image-quota";

const todayKey = (): string => new Date().toISOString().slice(0, 10);

function readUsage(date: string): number {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}-${date}`);
    const value = raw ? Number(raw) : 0;
    return Number.isFinite(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

function writeUsage(date: string, value: number): void {
  try {
    localStorage.setItem(`${STORAGE_KEY}-${date}`, String(value));
  } catch {
    // localStorage unavailable or full: the quota stays best-effort on this device.
  }
}

/** How many images have been analysed on the given date (default: today). */
export function dailyImageQuotaUsed(date: string = todayKey()): number {
  return readUsage(date);
}

/** Images left before the limit is reached on the given date. */
export function remainingDailyImageQuota(
  limit: number,
  date: string = todayKey(),
): number {
  return Math.max(0, limit - readUsage(date));
}

/** Whether the limit has been reached on the given date. */
export function isDailyQuotaExceeded(
  limit: number,
  date: string = todayKey(),
): boolean {
  return readUsage(date) >= limit;
}

/** Record one image analysis. Returns false when already exceeded. */
export function recordDailyImage(
  limit: number,
  date: string = todayKey(),
): boolean {
  const used = readUsage(date);
  if (used >= limit) return false;
  writeUsage(date, used + 1);
  return true;
}

/** Full quota status for a limit on a given date. */
export function dailyImageQuotaStatus(
  limit: number,
  date: string = todayKey(),
): DailyImageQuota {
  const used = readUsage(date);
  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    exceeded: used >= limit,
    record(): boolean {
      return recordDailyImage(limit, date);
    },
  };
}

/** Reactive daily quota for the assistant (limit from Supabase `app_settings`). */
export function useDailyImageQuota(): DailyImageQuota {
  const { data: settings } = useAppSettings();
  const limit = settings?.dailyImageQuota ?? 10;
  const [used, setUsed] = useState(() => readUsage(todayKey()));

  const record = useCallback((): boolean => {
    if (used >= limit) return false;
    writeUsage(todayKey(), used + 1);
    setUsed((u) => u + 1);
    return true;
  }, [used, limit]);

  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    exceeded: used >= limit,
    record,
  };
}
