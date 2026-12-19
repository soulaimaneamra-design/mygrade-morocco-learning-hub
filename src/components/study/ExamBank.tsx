import { useState } from "react";
import { ExternalLink, FileCheck2 } from "lucide-react";
import type { OfficialExam } from "@/data/officialExams";
import { cn } from "@/lib/utils";

export function ExamBank({ exams }: { exams: OfficialExam[] }) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      {exams.map((exam) => {
        const open = openId === exam.id;
        return (
          <article key={exam.id} className="overflow-hidden rounded-2xl border bg-card shadow-soft">
            <button
              type="button"
              onClick={() => setOpenId(open ? null : exam.id)}
              className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3 text-start"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary">
                <FileCheck2 className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold">{exam.title}</span>
                <span className="block text-xs text-muted-foreground">{exam.detail} · {exam.subject}</span>
              </span>
              <span className="rounded-full bg-success/10 px-2 py-1 text-[11px] font-semibold text-success">
                رسمي
              </span>
            </button>
            {open ? (
              <div className="border-t px-4 py-3">
                {exam.exercises.map((exercise) => (
                  <div key={exercise.title} className="space-y-2">
                    <p className="text-sm font-semibold">{exercise.title}</p>
                    <p className="text-sm leading-relaxed">{exercise.prompt}</p>
                    <div className={cn("rounded-xl bg-primary-soft p-3 text-sm", "text-secondary-foreground")}>
                      <p className="mb-1 font-semibold">خطوات التصحيح الرسمية المقترحة</p>
                      <ol className="list-decimal space-y-1 ps-5">
                        {exercise.correction.map((step) => <li key={step}>{step}</li>)}
                      </ol>
                    </div>
                  </div>
                ))}
                <a
                  href={exam.source}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold text-primary hover:bg-primary-soft"
                >
                  عرض الامتحان على {exam.sourceLabel}
                  <ExternalLink className="size-4" aria-hidden />
                </a>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
