/**
 * Gamification rules: XP awards, Pro rewards and the weekly leaderboard.
 *
 * Pure functions (no React, no storage) so every rule stays unit-testable,
 * like the grade rules in `grades.ts`. The app store holds the state and
 * persists it on this device; friend counts and other students' XP only
 * become real once a backend syncs them — the UI labels that honestly.
 */

export type XpKind = "lesson" | "quiz" | "challenge" | "pomodoro";

/** Base XP per completed activity (before the Pro x2 boost). */
export const XP_VALUES: Record<XpKind, number> = {
  lesson: 30,
  quiz: 20,
  challenge: 25,
  pomodoro: 50,
};

export const XP_KIND_LABELS: Record<XpKind, string> = {
  lesson: "إتمام درس",
  quiz: "إجابة صحيحة على سؤال اليوم",
  challenge: "تحدي الـ 60 ثانية",
  pomodoro: "جلسة تركيز (Pomodoro)",
};

/** MyGrade Pro members earn double XP on every activity. */
export const PRO_XP_MULTIPLIER = 2;

/** Redeeming earned XP: 1,000 XP buys 3 free Pro days. */
export const REDEEM_COST_XP = 1000;
export const REDEEM_DAYS = 3;

/** Inviting this many registered friends unlocks 7 free Pro days. */
export const REFERRAL_FRIENDS_FOR_REWARD = 5;
export const REFERRAL_REWARD_DAYS = 7;

export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface XpEvent {
  id: string;
  kind: XpKind;
  /** XP actually credited (after the Pro boost). */
  amount: number;
  /** XP before the boost. */
  base: number;
  boosted: boolean;
  /** ISO timestamp of the award. */
  at: string;
  /** Optional context, e.g. the lesson title. */
  label?: string;
}

export interface GamificationState {
  /** Spendable XP balance (redeeming deducts from it). */
  xp: number;
  /** Total XP ever earned; drives the leaderboard rank. */
  lifetimeXp: number;
  events: XpEvent[];
  /** Stable per-student code used in the referral link (?ref=…). */
  referralCode: string;
  /** Registered friends confirmed for this student (device-local demo count). */
  referralFriends: number;
  /** How many 5-friend rewards have already been granted. */
  referralRewardsGranted: number;
  /** ISO date until which Pro is active, or null when never granted. */
  proUntil: string | null;
}

export const emptyGamificationState: GamificationState = {
  xp: 0,
  lifetimeXp: 0,
  events: [],
  referralCode: "",
  referralFriends: 0,
  referralRewardsGranted: 0,
  proUntil: null,
};

/** XP credited for an activity, applying the Pro x2 boost when active. */
export function xpFor(kind: XpKind, isPro: boolean): number {
  const base = XP_VALUES[kind];
  return isPro ? base * PRO_XP_MULTIPLIER : base;
}

/** Whether Pro is currently active (granted days have not expired). */
export function isProActive(state: GamificationState, now: Date = new Date()): boolean {
  if (!state.proUntil) return false;
  const until = Date.parse(state.proUntil);
  return Number.isFinite(until) && until > now.getTime();
}

/** Whole days of Pro remaining (0 when inactive). */
export function proDaysRemaining(state: GamificationState, now: Date = new Date()): number {
  if (!state.proUntil) return 0;
  const until = Date.parse(state.proUntil);
  if (!Number.isFinite(until) || until <= now.getTime()) return 0;
  return Math.ceil((until - now.getTime()) / DAY_MS);
}

/** New `proUntil` after adding `days` to whichever is later: expiry or now. */
export function extendProUntil(
  state: GamificationState,
  days: number,
  now: Date = new Date(),
): string {
  const current = state.proUntil ? Date.parse(state.proUntil) : NaN;
  const base = Number.isFinite(current) && current > now.getTime() ? current : now.getTime();
  return new Date(base + days * DAY_MS).toISOString();
}

/** Credit XP for a completed activity and record the event. Pure. */
export function awardXp(
  state: GamificationState,
  kind: XpKind,
  options: { isPro: boolean; now?: Date; id: string; label?: string },
): GamificationState {
  const base = XP_VALUES[kind];
  const amount = xpFor(kind, options.isPro);
  const event: XpEvent = {
    id: options.id,
    kind,
    amount,
    base,
    boosted: options.isPro,
    at: (options.now ?? new Date()).toISOString(),
    ...(options.label ? { label: options.label } : {}),
  };
  return {
    ...state,
    xp: state.xp + amount,
    lifetimeXp: state.lifetimeXp + amount,
    events: [...state.events, event],
  };
}

/** XP earned during the last 7 days — the leaderboard's weekly score. */
export function weeklyXp(state: GamificationState, now: Date = new Date()): number {
  const from = now.getTime() - WEEK_MS;
  return state.events.reduce((sum, event) => {
    const at = Date.parse(event.at);
    return Number.isFinite(at) && at >= from && at <= now.getTime() ? sum + event.amount : sum;
  }, 0);
}

export interface RedeemResult {
  state: GamificationState;
  ok: boolean;
  /** Days granted (REDEEM_DAYS on success, 0 otherwise). */
  days: number;
}

/** Spend REDEEM_COST_XP to gain REDEEM_DAYS of Pro. Fails cleanly under budget. */
export function redeemXpForPro(state: GamificationState, now: Date = new Date()): RedeemResult {
  if (state.xp < REDEEM_COST_XP) return { state, ok: false, days: 0 };
  return {
    state: {
      ...state,
      xp: state.xp - REDEEM_COST_XP,
      proUntil: extendProUntil(state, REDEEM_DAYS, now),
    },
    ok: true,
    days: REDEEM_DAYS,
  };
}

export interface ReferralResult {
  state: GamificationState;
  /** True when this friend completed a group of 5 and 7 Pro days were granted. */
  rewarded: boolean;
}

/**
 * Count one more registered friend. Every REFERRAL_FRIENDS_FOR_REWARD friends
 * grants REFERRAL_REWARD_DAYS of Pro, exactly once per group.
 */
export function recordReferralFriend(
  state: GamificationState,
  now: Date = new Date(),
): ReferralResult {
  const friends = state.referralFriends + 1;
  const dueRewards = Math.floor(friends / REFERRAL_FRIENDS_FOR_REWARD);
  if (dueRewards <= state.referralRewardsGranted) {
    return { state: { ...state, referralFriends: friends }, rewarded: false };
  }
  return {
    state: {
      ...state,
      referralFriends: friends,
      referralRewardsGranted: dueRewards,
      proUntil: extendProUntil(state, REFERRAL_REWARD_DAYS, now),
    },
    rewarded: true,
  };
}

/** Unique referral link for a student code, e.g. …/rewards?ref=CODE. */
export function referralLinkFor(code: string, origin?: string): string {
  const base =
    origin ?? (typeof window !== "undefined" ? window.location.origin : "https://mygrade.morocco");
  return `${base}/rewards?ref=${encodeURIComponent(code)}`;
}

/** Extract the `ref` code from a referral link or URL; null when absent. */
export function referralCodeFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url, "https://mygrade.morocco");
    const ref = parsed.searchParams.get("ref");
    return ref && ref.trim() ? ref.trim() : null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Weekly leaderboard                                                  */
/* ------------------------------------------------------------------ */

export interface LeaderboardEntry {
  id: string;
  name: string;
  levelId: string;
  weeklyXp: number;
  isPro?: boolean;
  /** True for the current student, merged into the list. */
  isYou?: boolean;
}

/**
 * Weekly Top-N for one grade level: peers of the same level plus the current
 * student, sorted desc (name breaks ties deterministically), capped at limit.
 */
export function buildWeeklyLeaderboard(options: {
  peers: LeaderboardEntry[];
  you?: LeaderboardEntry | null;
  levelId: string;
  limit?: number;
}): LeaderboardEntry[] {
  const limit = options.limit ?? 10;
  const sameLevel = options.peers.filter((peer) => peer.levelId === options.levelId);
  const you = options.you && options.you.levelId === options.levelId ? [options.you] : [];
  return [...sameLevel, ...you]
    .slice()
    .sort((a, b) => b.weeklyXp - a.weeklyXp || a.name.localeCompare(b.name, "ar"))
    .slice(0, limit);
}

/** 1-based rank of an entry id in a sorted leaderboard, or null when absent. */
export function rankOf(entries: LeaderboardEntry[], id: string): number | null {
  const index = entries.findIndex((entry) => entry.id === id);
  return index === -1 ? null : index + 1;
}
