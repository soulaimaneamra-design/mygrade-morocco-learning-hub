import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, BookOpen } from "lucide-react";
import { z } from "zod";
import { PageHeader } from "@/components/layout/PageHeader";
import { LibraryList } from "@/components/study/LibraryList";
import { LessonDetail } from "@/components/study/LessonDetail";
import { StudyPlanner } from "@/components/study/StudyPlanner";
import { StudyTabs, studyTabs } from "@/components/study/StudyTabs";
import { DigitalNotebook } from "@/components/study/DigitalNotebook";
import { ScientificCalculator } from "@/components/tools/ScientificCalculator";
import { moroccanLessons, sampleLessons, type LibraryItem } from "@/data/sample";
import { ExamBank } from "@/components/study/ExamBank";
import { officialExams } from "@/data/officialExams";
import { useAppStore } from "@/store/app-store";
import { useExams } from "@/lib/curriculum";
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
  const { profile } = useAppStore();
  const examsQuery = useExams(profile.levelId || undefined, profile.streamId || undefined);
  const active = studyTabs.find((t) => t.id === tab)?.id ?? "lessons";
  const [selectedLesson, setSelectedLesson] = useState<LibraryItem | null>(null);

  // Sample lessons paired with their sample content by index (graceful
  // fallback when lengths differ); exams are the plain sample list.
  const lessonsWithContent = sampleLessons.map((lesson, index) => ({
    ...lesson,
    content: moroccanLessons[index],
  }));

  const handleLessonClick = (lesson: LibraryItem) => setSelectedLesson(lesson);

  if (selectedLesson) {
    const lesson = lessonsWithContent.find((l) => l.id === selectedLesson.id) ?? selectedLesson;
    return (
      <div className="min-h-screen pb-28">
        <div className="mx-auto max-w-3xl px-5 pt-5">
          <button
            type="button"
            onClick={() => setSelectedLesson(null)}
            className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-primary outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <ArrowRight className="size-4" aria-hidden />
            عودة إلى قائمة الدروس
          </button>
        </div>
        <LessonDetail lesson={lesson} />
      </div>
    );
  }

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
              onLessonClick={handleLessonClick}
              notice=""
            />
          ) : null}
          {active === "exams" ? (
            <ExamBank exams={[
              ...officialExams.filter((exam) =>
                (!profile.levelId || exam.levelId === profile.levelId) &&
                (!profile.streamId || exam.streamId === null || exam.streamId === profile.streamId)
              ),
              ...examsQuery.data
                ?.filter((exam) => exam.levelId === (profile.levelId || exam.levelId))
                .filter((exam) => !exam.id.startsWith("official-"))
                .map((exam) => ({
                  id: exam.id,
                  levelId: exam.levelId,
                  streamId: exam.streamId,
                  subject: exam.subject,
                  title: exam.title,
                  detail: exam.detail || "امتحان مضاف من الإدارة",
                  session: "الدورة العادية" as const,
                  year: 2025,
                  exercises: [{ title: "تمرين مضاف من الإدارة", prompt: exam.detail || "راجع نص الامتحان من المصدر المعتمد.", correction: ["اقرأ المعطيات وحدد المطلوب.", "طبّق الخطة المناسبة للمادة.", "تحقق من النتيجة والوحدة أو السياق."] }],
                  source: "https://telmidtice.men.gov.ma",
                  sourceLabel: "بوابة التلميذ التربوية الرسمية",
                })) ?? [],
            ]} />
          ) : null}
          {active === "planner" ? <StudyPlanner /> : null}
          {active === "notebook" ? <DigitalNotebook /> : null}
          {active === "calculator" ? <ScientificCalculator /> : null}
        </div>

      </main>
    </div>
  );
}
