import { describe, expect, it } from "vitest";
import {
  REDEEM_COST_XP,
  REDEEM_DAYS,
  REFERRAL_FRIENDS_FOR_REWARD,
  REFERRAL_REWARD_DAYS,
  awardXp,
  buildWeeklyLeaderboard,
  emptyGamificationState,
  isProActive,
  proDaysRemaining,
  rankOf,
  recordReferralFriend,
  redeemXpForPro,
  referralCodeFromUrl,
  referralLinkFor,
  weeklyXp,
  xpFor,
  type GamificationState,
} from "@/lib/gamification";

const now = new Date("2026-01-07T12:00:00.000Z");

const base: GamificationState = { ...emptyGamificationState, referralCode: "MG-YOUSSEF-1A2B" };

describe("XP awards", () => {
  it("credits base XP per activity", () => {
    expect(xpFor("lesson", false)).toBe(30);
    expect(xpFor("pomodoro", false)).toBe(50);
    expect(xpFor("challenge", false)).toBe(25);
    expect(xpFor("quiz", false)).toBe(20);
  });

  it("doubles XP for Pro members (2x boost)", () => {
    expect(xpFor("lesson", true)).toBe(60);
    expect(xpFor("pomodoro", true)).toBe(100);
  });

  it("records the event and grows balance + lifetime XP", () => {
    const next = awardXp(base, "lesson", { isPro: false, now, id: "e1", label: "المعادلات" });
    expect(next.xp).toBe(30);
    expect(next.lifetimeXp).toBe(30);
    expect(next.events).toHaveLength(1);
    expect(next.events[0]).toMatchObject({ kind: "lesson", amount: 30, base: 30, boosted: false });
    // pure: the input state is untouched
    expect(base.xp).toBe(0);
    expect(base.events).toHaveLength(0);
  });

  it("marks boosted events", () => {
    const next = awardXp(base, "quiz", { isPro: true, now, id: "e2" });
    expect(next.events[0]).toMatchObject({ amount: 40, boosted: true });
  });
});

describe("weekly XP window", () => {
  it("counts only events from the last 7 days", () => {
    let state = base;
    state = awardXp(state, "lesson", {
      isPro: false,
      now: new Date("2026-01-06T12:00:00Z"),
      id: "recent",
    });
    state = awardXp(state, "lesson", {
      isPro: false,
      now: new Date("2025-12-20T12:00:00Z"),
      id: "old",
    });
    expect(weeklyXp(state, now)).toBe(30);
    expect(state.lifetimeXp).toBe(60);
  });
});

describe("Pro via XP redemption", () => {
  it("refuses below 1,000 XP", () => {
    const result = redeemXpForPro(base, now);
    expect(result.ok).toBe(false);
    expect(result.days).toBe(0);
    expect(result.state).toBe(base);
  });

  it("spends 1,000 XP for 3 Pro days", () => {
    const rich: GamificationState = { ...base, xp: 1250 };
    const result = redeemXpForPro(rich, now);
    expect(result.ok).toBe(true);
    expect(result.days).toBe(REDEEM_DAYS);
    expect(result.state.xp).toBe(250);
    expect(isProActive(result.state, now)).toBe(true);
    expect(proDaysRemaining(result.state, now)).toBe(3);
  });

  it("stacks new days on top of a still-active Pro period", () => {
    const active: GamificationState = { ...base, xp: 1000, proUntil: "2026-01-09T12:00:00.000Z" };
    const result = redeemXpForPro(active, now);
    expect(proDaysRemaining(result.state, now)).toBe(5);
  });
});

describe("referral rewards", () => {
  it("grants 7 Pro days exactly at the 5th friend, once per group", () => {
    let state = base;
    for (let i = 1; i <= REFERRAL_FRIENDS_FOR_REWARD - 1; i += 1) {
      const step = recordReferralFriend(state, now);
      expect(step.rewarded).toBe(false);
      state = step.state;
    }
    expect(isProActive(state, now)).toBe(false);

    const fifth = recordReferralFriend(state, now);
    expect(fifth.rewarded).toBe(true);
    expect(proDaysRemaining(fifth.state, now)).toBe(REFERRAL_REWARD_DAYS);

    // a 6th friend does not re-grant
    const sixth = recordReferralFriend(fifth.state, now);
    expect(sixth.rewarded).toBe(false);
    expect(proDaysRemaining(sixth.state, now)).toBe(REFERRAL_REWARD_DAYS);
  });

  it("builds ?ref= links and reads the code back", () => {
    const link = referralLinkFor("MG-YOUSSEF-1A2B", "https://mygrade.morocco");
    expect(link).toBe("https://mygrade.morocco/rewards?ref=MG-YOUSSEF-1A2B");
    expect(referralCodeFromUrl(link)).toBe("MG-YOUSSEF-1A2B");
    expect(referralCodeFromUrl("/rewards")).toBeNull();
    expect(referralCodeFromUrl("/rewards?ref=")).toBeNull();
  });
});

describe("weekly leaderboard", () => {
  const peers = [
    { id: "a", name: "أمينة", levelId: "b2", weeklyXp: 300 },
    { id: "b", name: "بلال", levelId: "b2", weeklyXp: 500 },
    { id: "c", name: "سارة", levelId: "b1", weeklyXp: 999 },
  ];

  it("keeps the same level only, sorts desc and merges the current student", () => {
    const board = buildWeeklyLeaderboard({
      peers,
      you: { id: "you", name: "أنت", levelId: "b2", weeklyXp: 400, isYou: true },
      levelId: "b2",
    });
    expect(board.map((e) => e.id)).toEqual(["b", "you", "a"]);
    expect(rankOf(board, "you")).toBe(2);
  });

  it("caps at the top 10 and never breaks on an empty level", () => {
    const many = Array.from({ length: 15 }, (_, i) => ({
      id: `p${i}`,
      name: `تلميذ ${i}`,
      levelId: "c3",
      weeklyXp: 100 - i,
    }));
    expect(buildWeeklyLeaderboard({ peers: many, levelId: "c3" })).toHaveLength(10);
    expect(buildWeeklyLeaderboard({ peers, levelId: "p6" })).toEqual([]);
    expect(REDEEM_COST_XP).toBe(1000);
  });
});
