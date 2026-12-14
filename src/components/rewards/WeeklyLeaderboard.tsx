import { Crown, Medal, Trophy } from "lucide-react";
import { SampleTag } from "@/components/home/SampleTag";
import { curriculumLevelLabel } from "@/data/levels";
import type { LeaderboardEntry } from "@/lib/gamification";
import { cn } from "@/lib/utils";
import { ProBadge } from "./ProBadge";

const rankStyle = (rank: number) =>
  rank === 1
    ? "bg-amber-400 text-amber-950"
    : rank === 2
      ? "bg-zinc-300 text-zinc-800 dark:bg-zinc-600 dark:text-zinc-100"
      : rank === 3
        ? "bg-amber-700 text-amber-50"
        : "bg-muted text-muted-foreground";

interface WeeklyLeaderboardProps {
  entries: LeaderboardEntry[];
  /** Grade level the board is filtered by. */
  levelId: string;
  /** True when entries are illustrative fallback peers, not real students. */
  isSample?: boolean;
}

/** Weekly Top-10 for one grade level, with the current student highlighted. */
export function WeeklyLeaderboard({ entries, levelId, isSample = false }: WeeklyLeaderboardProps) {
  if (entries.length === 0) {
    return (
      <section
        className="rounded-2xl border border-dashed bg-card p-6 text-center shadow-soft"
        aria-live="polite"
      >
        <Trophy className="mx-auto size-8 text-primary" aria-hidden />
        <p className="mt-2 text-sm font-semibold">
          لا توجد نتائج بعد في {curriculumLevelLabel(levelId)}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          أكمل الدروس والاختبارات هذا الأسبوع لتظهر هنا في لوحة الشرف.
        </p>
      </section>
    );
  }

  return (
    <section
      className="rounded-2xl border bg-card p-4 shadow-soft"
      aria-labelledby="leaderboard-title"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Trophy className="size-5 text-amber-500" aria-hidden />
        <h3 id="leaderboard-title" className="text-base font-semibold">
          لوحة الشرف الأسبوعية
        </h3>
        <span className="text-xs text-muted-foreground">
          {curriculumLevelLabel(levelId)} · آخر 7 أيام
        </span>
        {isSample ? <SampleTag label="زملاء تجريبيون" /> : null}
      </div>

      <ol className="space-y-2">
        {entries.map((entry, index) => {
          const rank = index + 1;
          return (
            <li
              key={entry.id}
              className={cn(
                "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3",
                entry.isYou ? "border-primary bg-primary-soft shadow-soft" : "bg-background",
                rank === 1 && !entry.isYou && "border-amber-400/60 bg-amber-400/10",
              )}
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold",
                  rankStyle(rank),
                )}
                aria-label={`المرتبة ${rank}`}
              >
                {rank <= 3 ? (
                  <Medal className="size-5" aria-hidden />
                ) : (
                  <span dir="ltr">{rank}</span>
                )}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-semibold">
                    {entry.isYou ? "أنت" : entry.name}
                  </span>
                  {entry.isPro ? <ProBadge /> : null}
                </span>
                {rank === 1 ? (
                  <span className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    <Crown className="size-3" aria-hidden /> متصدر هذا الأسبوع
                  </span>
                ) : null}
              </span>
              <span className="text-end">
                <span className="block font-display text-base font-semibold text-primary" dir="ltr">
                  {entry.weeklyXp.toLocaleString("en-US")}
                </span>
                <span className="block text-[11px] text-muted-foreground">نقطة خبرة</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
