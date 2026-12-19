import {
  mentionFor,
  overallAverage,
  parseCoefficient,
  subjectAverage,
  type Subject,
} from "@/lib/grades";
import { ShareGradeStory } from "./ShareGradeStory";
import { useEffect } from "react";
import { useAppStore } from "@/store/app-store";

export function GradeSummary({ subjects }: { subjects: Subject[] }) {
  const average = overallAverage(subjects);
  const { setCalculatedAverage } = useAppStore();
  useEffect(() => {
    setCalculatedAverage(average);
  }, [average, setCalculatedAverage]);
  const counted = subjects.filter(
    (s) => subjectAverage(s.grades) !== null && parseCoefficient(s.coefficient) !== null,
  ).length;

  return (
    <div className="rounded-2xl bg-card p-5 text-center shadow-lift" aria-live="polite">
      <p className="text-sm text-muted-foreground">المعدل العام</p>
      <p className="mt-1 font-display text-5xl font-semibold text-primary" dir="ltr">
        {average === null ? "—" : average.toFixed(2)}
        <span className="text-lg text-muted-foreground"> / 20</span>
      </p>
      <p className="mt-2 text-sm font-medium">
        {average === null ? "أدخل نقطك ليُحسب المعدل" : mentionFor(average)}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        محسوب على {counted} من {subjects.length} مواد
      </p>
      <ShareGradeStory />
    </div>
  );
}
