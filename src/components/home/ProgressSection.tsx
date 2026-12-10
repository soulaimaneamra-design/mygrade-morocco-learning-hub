import type { ProgressStat, SubjectProgress } from "@/data/sample";

interface ProgressSectionProps {
  stats: ProgressStat[];
  subjects: SubjectProgress[];
}

/** Displays progress figures. Real figures need a student account and stored activity. */
export function ProgressSection({ stats, subjects }: ProgressSectionProps) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft">
      <dl className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl bg-primary-soft px-2 py-3 text-center">
            <dd className="font-display text-2xl font-semibold text-primary">{stat.value}</dd>
            <dt className="mt-1 text-[11px] text-secondary-foreground">{stat.label}</dt>
          </div>
        ))}
      </dl>

      <ul className="mt-4 space-y-3">
        {subjects.map((item) => (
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

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        هذه أرقام توضيحية فقط. سيظهر تقدمك الحقيقي بعد إضافة حساب التلميذ وحفظ نشاطك.
      </p>
    </div>
  );
}
