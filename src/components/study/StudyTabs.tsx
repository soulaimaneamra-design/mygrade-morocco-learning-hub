import { Link } from "@tanstack/react-router";
import type { StudyTab } from "@/data/features";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/store/language-store";

export const studyTabs: { id: StudyTab; label: string }[] = [
  { id: "lessons", label: "الدروس" },
  { id: "exams", label: "الامتحانات" },
  { id: "planner", label: "المخطط" },
  { id: "notebook", label: "دفتر رقمي" },
  { id: "calculator", label: "حاسبة علمية" },
];

export function StudyTabs({ active }: { active: StudyTab }) {
  const { t } = useLanguage();
  const labels: Record<string,string> = {
    lessons:t("study.lessons"), exams:t("study.exams"), planner:t("study.planner"), notebook:t("study.notebook"), calculator:t("study.calculator"),
  };
  return (
    <nav aria-label="أقسام الدراسة" className="grid grid-cols-3 gap-1 rounded-2xl bg-card p-1 shadow-lift md:grid-cols-5">
      {studyTabs.map((tab) => (
        <Link
          key={tab.id}
          to="/study"
          search={{ tab: tab.id }}
          replace
          resetScroll={false}
          aria-current={tab.id === active ? "page" : undefined}
          className={cn(
            "grid h-11 place-items-center rounded-xl text-sm font-semibold text-muted-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
            tab.id === active && "bg-primary text-primary-foreground",
          )}
        >
          {labels[tab.id]}
        </Link>
      ))}
    </nav>
  );
}
