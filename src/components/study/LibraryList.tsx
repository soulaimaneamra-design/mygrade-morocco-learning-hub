import type { LucideIcon } from "lucide-react";
import { Notice } from "@/components/shared/Notice";
import type { LibraryItem, LessonContent } from "@/data/sample";
import { useLanguage } from "@/store/language-store";

interface LibraryListProps {
  items: LibraryItem[];
  icon: LucideIcon;
  /** What is missing, e.g. why the items cannot be opened yet. */
  notice: string;
  onLessonClick?: (lesson: LibraryItem) => void;
}

/** Preview of a content library. Items are examples and cannot be opened until content exists. */
export function LibraryList({ items, icon: Icon, notice, onLessonClick }: LibraryListProps) {
  const { t } = useLanguage();
  return (
    <div className="space-y-3">
      {notice && <Notice tone="backend">{notice}</Notice>}
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="rounded-2xl border bg-card p-3 shadow-soft"
          >
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{item.title}</p>
              <p className="truncate text-xs text-muted-foreground">
                {item.subject} · {item.detail}
              </p>
            </div>
            </div>
            {onLessonClick && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  className="rounded-xl border bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-soft"
                  onClick={() => onLessonClick(item)}
                >
                  {t("study.explainWithAssistant")}
                </button>
                <button
                  className="rounded-xl border bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-soft"
                  onClick={() => alert("Download PDF summary")}
                >
                  {t("study.downloadPdf")}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
