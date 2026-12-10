import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, FileText } from "lucide-react";
import { z } from "zod";
import { PageHeader } from "@/components/layout/PageHeader";
import { Notice } from "@/components/shared/Notice";
import { LibraryList } from "@/components/study/LibraryList";
import { StudyPlanner } from "@/components/study/StudyPlanner";
import { StudyTabs, studyTabs } from "@/components/study/StudyTabs";
import { sampleExams, sampleLessons } from "@/data/sample";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/study")({
  validateSearch: z.object({ tab: z.string().optional() }),
  head: () => ({
    meta: pageMeta(
      "الدراسة — MyGrade",
      "الدروس، الامتحانات ومخطط المراجعة للتلاميذ المغاربة من الابتدائي إلى الباكالوريا.",
    ),
  }),
  component: StudyPage,
});

function StudyPage() {
  const { tab } = Route.useSearch();
  const active = studyTabs.find((t) => t.id === tab)?.id ?? "lessons";

  return (
    <div className="min-h-screen pb-28">
      <PageHeader title="الدراسة" subtitle="الدروس، الامتحانات ومخطط المراجعة" />
      <main className="mx-auto max-w-3xl px-5 pt-5">
        <StudyTabs active={active} />

        <div className="mt-5">
          {active === "lessons" ? (
            <LibraryList
              items={sampleLessons}
              icon={BookOpen}
              notice="مكتبة الدروس غير متوفرة بعد. العناوين أسفله أمثلة توضيحية ولا يمكن فتحها: المحتوى يتطلب خادماً."
            />
          ) : null}
          {active === "exams" ? (
            <LibraryList
              items={sampleExams}
              icon={FileText}
              notice="مكتبة الامتحانات غير متوفرة بعد. العناوين أسفله أمثلة توضيحية ولا يمكن فتحها: الملفات تتطلب خادماً."
            />
          ) : null}
          {active === "planner" ? <StudyPlanner /> : null}
        </div>

        {active === "planner" ? null : (
          <Notice className="mt-5">الدفتر الرقمي سيُضاف هنا لاحقاً، ويتطلب هو أيضاً خادماً.</Notice>
        )}
      </main>
    </div>
  );
}
