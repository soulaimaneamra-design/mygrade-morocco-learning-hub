import { createFileRoute } from "@tanstack/react-router";
import { GradeCalculator } from "@/components/grades/GradeCalculator";
import { PageHeader } from "@/components/layout/PageHeader";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/grades")({
  head: () => ({
    meta: pageMeta(
      "حاسبة المعدل — MyGrade",
      "احسب معدلك العام حسب المواد والمعاملات ونقط الفروض، للتلاميذ المغاربة.",
    ),
  }),
  component: GradesPage,
});

function GradesPage() {
  return (
    <div className="min-h-screen pb-28">
      <PageHeader title="حاسبة المعدل" subtitle="المواد، المعاملات ونقط الفروض" />
      <main className="mx-auto max-w-3xl px-5 pt-5">
        <GradeCalculator />
      </main>
    </div>
  );
}
