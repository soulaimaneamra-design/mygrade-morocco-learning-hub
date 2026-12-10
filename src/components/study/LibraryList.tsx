import type { LucideIcon } from "lucide-react";
import { SampleTag } from "@/components/home/SampleTag";
import { Notice } from "@/components/shared/Notice";
import type { LibraryItem } from "@/data/sample";

interface LibraryListProps {
  items: LibraryItem[];
  icon: LucideIcon;
  /** What is missing, e.g. why the items cannot be opened yet. */
  notice: string;
}

/** Preview of a content library. Items are examples and cannot be opened until content exists. */
export function LibraryList({ items, icon: Icon, notice }: LibraryListProps) {
  return (
    <div className="space-y-3">
      <Notice tone="backend">{notice}</Notice>
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{item.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {item.subject} · {item.detail}
              </p>
            </div>
            <SampleTag label="مثال" />
          </li>
        ))}
      </ul>
    </div>
  );
}
