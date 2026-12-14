import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Gift, Trophy, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Notice } from "@/components/shared/Notice";
import { SampleTag } from "@/components/home/SampleTag";
import { ChallengesCard } from "@/components/rewards/ChallengesCard";
import { ReferralCard } from "@/components/rewards/ReferralCard";
import { WeeklyLeaderboard } from "@/components/rewards/WeeklyLeaderboard";
import { XpCard } from "@/components/rewards/XpCard";
import { sampleLeaderboardPeers } from "@/data/gamification";
import { curriculumLevelLabel, schoolLevelGroups } from "@/data/levels";
import {
  buildWeeklyLeaderboard,
  referralLinkFor,
  weeklyXp,
  type LeaderboardEntry,
} from "@/lib/gamification";
import { pageMeta } from "@/lib/seo";
import { useAppStore } from "@/store/app-store";

const searchSchema = z.object({
  ref: z.string().optional(),
  level: z.string().optional(),
});

export const Route = createFileRoute("/rewards")({
  validateSearch: searchSchema,
  head: () => ({
    meta: pageMeta(
      "لوحة الشرف والمكافآت — MyGrade",
      "نقاط الخبرة، لوحة الشرف الأسبوعية، روابط الدعوة واستبدال النقاط بأيام Pro مجانية.",
    ),
  }),
  component: RewardsPage,
});

function RewardsPage() {
  const { profile, gamification, isPro, awardXp, redeemPro, countReferralFriend } = useAppStore();
  const { ref, level } = Route.useSearch();
  const navigate = Route.useNavigate();

  const selectedLevel = level ?? profile.levelId ?? schoolLevelGroups[2]?.levels[1]?.id ?? "b2";
  const referralLink = referralLinkFor(gamification.referralCode || "MG-GUEST");

  const entries = useMemo<LeaderboardEntry[]>(() => {
    const you: LeaderboardEntry | null = profile.levelId
      ? {
          id: "you",
          name: profile.name.trim() || "أنت",
          levelId: profile.levelId,
          weeklyXp: weeklyXp(gamification),
          isPro,
          isYou: true,
        }
      : null;
    return buildWeeklyLeaderboard({
      peers: sampleLeaderboardPeers,
      you,
      levelId: selectedLevel,
      limit: 10,
    });
  }, [gamification, isPro, profile.levelId, profile.name, selectedLevel]);

  const switchLevel = (levelId: string) =>
    void navigate({
      to: "/rewards",
      search: { ref, level: levelId },
      replace: true,
      resetScroll: false,
    });

  return (
    <div className="min-h-screen pb-28">
      <PageHeader
        title="لوحة الشرف والمكافآت"
        subtitle="نقاط الخبرة · الدعوات · أيام Pro المجانية"
      />
      <main className="mx-auto max-w-3xl space-y-4 px-5 pt-5">
        {ref ? (
          <p
            className="rounded-2xl border border-dashed border-primary/30 bg-primary-soft p-3 text-sm leading-relaxed text-secondary-foreground"
            role="status"
          >
            وصلت عبر رابط دعوة{" "}
            <span dir="ltr" className="font-mono font-semibold">
              {ref}
            </span>
            . سجّل حسابك ثم شارك رابطك الخاص أدناه لتربح أيام Pro.
          </p>
        ) : null}

        <XpCard gamification={gamification} isPro={isPro} onRedeem={redeemPro} />

        <section aria-labelledby="leaderboard-section-title">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Trophy className="size-5 text-amber-500" aria-hidden />
            <h2 id="leaderboard-section-title" className="text-lg font-semibold">
              المتصدرون هذا الأسبوع
            </h2>
            <SampleTag label="بيانات تجريبية" />
          </div>

          <label className="mb-3 block">
            <span className="mb-1 block text-[11px] text-muted-foreground">المستوى الدراسي</span>
            <select
              value={selectedLevel}
              onChange={(event) => switchLevel(event.target.value)}
              aria-label="تصفية لوحة الشرف حسب المستوى"
              className="h-11 w-full rounded-xl border bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              {schoolLevelGroups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.levels.map((levelOption) => (
                    <option key={levelOption.id} value={levelOption.id}>
                      {levelOption.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <WeeklyLeaderboard entries={entries} levelId={selectedLevel} isSample />
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            الترتيب حسب نقاط الخبرة المكتسبة خلال آخر 7 أيام في{" "}
            {curriculumLevelLabel(selectedLevel)}. الزملاء المعروضون مثال توضيحي حتى تُربط الحسابات
            الحقيقية بالخادم.
          </p>
        </section>

        <div className="flex items-center gap-2">
          <Gift className="size-5 text-primary" aria-hidden />
          <h2 className="text-lg font-semibold">اربح أيام Pro</h2>
        </div>

        <ChallengesCard gamification={gamification} onAward={awardXp} />

        <div className="flex items-center gap-2">
          <Users className="size-5 text-primary" aria-hidden />
          <h2 className="text-lg font-semibold">الدعوات والمكافآت</h2>
        </div>
        <ReferralCard
          link={referralLink}
          friends={gamification.referralFriends}
          onCountFriend={countReferralFriend}
        />

        <Notice tone="backend">
          النقاط، الأصدقاء المدعوون ولوحة الشرف تُحفظ حالياً على هذا الجهاز فقط. عند ربط الحسابات
          بخادم، ستُزامَن نقاطك ودعواتك وترتيبك مع زملائك الحقيقيين.
        </Notice>

        <p className="sr-only">المستوى المختار: {curriculumLevelLabel(selectedLevel)}</p>
      </main>
    </div>
  );
}
