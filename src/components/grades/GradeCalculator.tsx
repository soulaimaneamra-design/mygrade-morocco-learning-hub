import { Plus, RotateCcw } from "lucide-react";
import { Notice } from "@/components/shared/Notice";
import { starterSubjects } from "@/data/sample";
import { newId, useAppStore } from "@/store/app-store";
import { GradeSummary } from "./GradeSummary";
import { SubjectCard } from "./SubjectCard";

export function GradeCalculator() {
  const { subjects, setSubjects } = useAppStore();

  return (
    <div className="space-y-4">
      <GradeSummary subjects={subjects} />

      <Notice>
        المواد والمعاملات المقترحة مجرد نقطة بداية، وهي تختلف حسب المستوى والشعبة: عدّلها لتطابق
        مقررك.
      </Notice>

      <ul className="space-y-3">
        {subjects.map((subject) => (
          <SubjectCard
            key={subject.id}
            subject={subject}
            onChange={(next) =>
              setSubjects((prev) => prev.map((s) => (s.id === next.id ? next : s)))
            }
            onRemove={() => setSubjects((prev) => prev.filter((s) => s.id !== subject.id))}
          />
        ))}
      </ul>

      {subjects.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
          لا توجد مواد. أضف مادة لتبدأ.
        </p>
      ) : null}

      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <button
          type="button"
          onClick={() =>
            setSubjects((prev) => [
              ...prev,
              { id: newId(), name: "", coefficient: "1", grades: ["", ""] },
            ])
          }
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground"
        >
          <Plus className="size-4" aria-hidden />
          إضافة مادة
        </button>
        <button
          type="button"
          onClick={() => setSubjects(starterSubjects)}
          className="flex h-12 items-center justify-center gap-2 rounded-xl border bg-card px-4 text-sm font-medium"
        >
          <RotateCcw className="size-4" aria-hidden />
          إعادة التعيين
        </button>
      </div>

      <Notice tone="backend">
        الحاسبة تعمل على هاتفك، لكن النقط لا تُحفظ: تضيع عند إغلاق التطبيق. حفظها يتطلب حساباً
        وخادماً.
      </Notice>
    </div>
  );
}
