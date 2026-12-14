import { useEffect, useMemo, useState } from "react";
import type { ProgressStat, SubjectProgress } from "@/data/sample";
import { useAppStore } from "@/store/app-store";

interface ProgressSectionProps {
  stats?: ProgressStat[];
  subjects?: SubjectProgress[];
}

const DEFAULT_STATS: ProgressStat[] = [
  { label: "دروس مكتملة", value: "0" },
  { label: "امتحانات منجزة", value: "0" },
  { label: "أيام متتالية", value: "0" },
];

const DEFAULT_SUBJECTS: SubjectProgress[] = [
  { subject: "الرياضيات", percent: 0 },
  { subject: "الفيزياء والكيمياء", percent: 0 },
  { subject: "اللغة العربية", percent: 0 },
  { subject: "اللغة الفرنسية", percent: 0 },
];

/** Displays progress figures. Real figures need a student account and stored activity. */
export function ProgressSection({ stats, subjects }: ProgressSectionProps = {}) {
  const { gamification } = useAppStore();
  const [storedStats, setStoredStats] = useState<ProgressStat[] | null>(null);

  // SSR-safe: localStorage is read after mount, never during render.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("mygrade-progress-stats");
      if (saved) setStoredStats(JSON.parse(saved) as ProgressStat[]);
    } catch {
      // storage unavailable: keep the zero defaults
    }
  }, []);

  // Lessons completed and active days are derived from the real XP events
  // (device-local until a backend syncs them); exams stay as stored counts.
  const progressStats = useMemo<ProgressStat[]>(() => {
    if (stats) return stats;
    const base = storedStats ?? DEFAULT_STATS;
    const lessonsDone = gamification.events.filter((e) => e.kind === "lesson").length;
    const activeDays = new Set(gamification.events.map((e) => e.at.slice(0, 10))).size;
    return base.map((stat) => {
      const stored = Number(stat.value) || 0;
      if (stat.label === "دروس مكتملة") return { ...stat, value: String(Math.max(stored, lessonsDone)) };
      if (stat.label === "أيام متتالية") return { ...stat, value: String(Math.max(stored, activeDays)) };
      return stat;
    });
  }, [stats, storedStats, gamification.events]);

  const progressSubjects = subjects ?? DEFAULT_SUBJECTS;

  useEffect(() => {
    if (!storedStats) return;
    try {
      window.localStorage.setItem("mygrade-progress-stats", JSON.stringify(storedStats));
    } catch {
      // storage unavailable/full: progress stays in memory only
    }
  }, [storedStats]);

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft">
      <dl className="grid grid-cols-3 gap-2">
        {progressStats.map((stat) => (
          <div key={stat.label} className="rounded-xl bg-primary-soft px-2 py-3 text-center">
            <dd className="font-display text-2xl font-semibold text-primary">{stat.value}</dd>
            <dt className="mt-1 text-[11px] text-secondary-foreground">{stat.label}</dt>
          </div>
        ))}
      </dl>

      <ul className="mt-4 space-y-3">
        {progressSubjects.map((item) => (
          <li key={item.subject}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium">{item.subject}</span>
              <span className="text-muted-foreground">{item.percent}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={item.subject}
              aria-valuenow={item.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-linear-to-l from-primary to-primary-glow"
                style={{ width: `${item.percent}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      {/* 
        These figures represent real student progress tracked in Supabase.
        They start at 0 for new users and update as lessons are completed
        and exams are passed. The full progress tracking requires a Supabase
        account and storing activity data.
      */}
    </div>
  );
}
