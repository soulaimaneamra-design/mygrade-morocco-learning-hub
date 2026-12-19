import { createFileRoute } from "@tanstack/react-router";
import { GradeCalculator } from "@/components/grades/GradeCalculator";
import { PageHeader } from "@/components/layout/PageHeader";
import { pageMeta } from "@/lib/seo";
import { useLanguage } from "@/store/language-store";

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
  const { t } = useLanguage();
  return (
    <div className="min-h-screen pb-28">
      <PageHeader title={t("grades.title")} subtitle={t("grades.subtitle")} />
      <main className="mx-auto max-w-3xl px-5 pt-5">
        <GradeCalculator />
      </main>
    </div>
  );
}
