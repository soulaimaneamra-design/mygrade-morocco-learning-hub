import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, BookOpen, FileText } from "lucide-react";
import { z } from "zod";
import { PageHeader } from "@/components/layout/PageHeader";
import { LibraryList } from "@/components/study/LibraryList";
import { LessonDetail } from "@/components/study/LessonDetail";
import { StudyPlanner } from "@/components/study/StudyPlanner";
import { StudyTabs, studyTabs } from "@/components/study/StudyTabs";
import { DigitalNotebook } from "@/components/study/DigitalNotebook";
import { ScientificCalculator } from "@/components/tools/ScientificCalculator";
import { moroccanLessons, sampleExams, sampleLessons, type LibraryItem } from "@/data/sample";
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
            <LibraryList items={sampleExams} icon={FileText} notice="" />
          ) : null}
          {active === "planner" ? <StudyPlanner /> : null}
          {active === "notebook" ? <DigitalNotebook /> : null}
          {active === "calculator" ? <ScientificCalculator /> : null}
        </div>

      </main>
    </div>
  );
}
