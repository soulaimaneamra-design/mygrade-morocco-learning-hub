import type { LucideIcon } from "lucide-react";
import type { FeatureStatus } from "@/data/features";
import { StatusBadge } from "./StatusBadge";

export interface PlannedItem {
  title: string;
  description: string;
  status: FeatureStatus;
}

interface ComingSoonPageProps {
  title: string;
  intro: string;
  icon: LucideIcon;
  items: PlannedItem[];
}

/** Honest placeholder for a tab that is planned but not built yet. */
export function ComingSoonPage({ title, intro, icon: Icon, items }: ComingSoonPageProps) {
  return (
    <div className="min-h-screen pb-28">
      <header className="bg-hero rounded-b-[2rem] px-5 pt-10 pb-10 text-primary-foreground">
        <div className="mx-auto max-w-3xl">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary-foreground/15 ring-1 ring-primary-foreground/25">
            <Icon className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-primary-foreground/85">{intro}</p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pt-6">
        <div className="rounded-2xl border border-dashed border-primary/30 bg-primary-soft p-4 text-sm leading-relaxed text-secondary-foreground">
          هذه الصفحة لم تُنجز بعد. ستُضاف في المراحل القادمة من التطبيق.
        </div>

        <h2 className="mt-6 mb-3 text-lg font-semibold">ما الذي سيُضاف هنا؟</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.title} className="rounded-2xl border bg-card p-4 shadow-soft">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <h3 className="min-w-0 font-semibold">{item.title}</h3>
                <StatusBadge status={item.status} className="shrink-0" />
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
