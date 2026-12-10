import { Minus, Plus, Trash2 } from "lucide-react";
import { parseCoefficient, parseGrade, subjectAverage, type Subject } from "@/lib/grades";
import { cn } from "@/lib/utils";

interface SubjectCardProps {
  subject: Subject;
  onChange: (subject: Subject) => void;
  onRemove: () => void;
}

const numeric = (value: string) => value.replace(/[^\d.,]/g, "").slice(0, 5);
const field =
  "h-11 rounded-xl border bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

export function SubjectCard({ subject, onChange, onRemove }: SubjectCardProps) {
  const average = subjectAverage(subject.grades);
  const coefficientInvalid = parseCoefficient(subject.coefficient) === null;
  const label = subject.name || "مادة بدون اسم";

  const setGrade = (index: number, value: string) =>
    onChange({ ...subject, grades: subject.grades.map((g, i) => (i === index ? numeric(value) : g)) });

  return (
    <li className="rounded-2xl border bg-card p-4 shadow-soft">
      <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_auto] items-end gap-2">
        <label className="min-w-0">
          <span className="mb-1 block text-[11px] text-muted-foreground">المادة</span>
          <input
            value={subject.name}
            onChange={(e) => onChange({ ...subject, name: e.target.value })}
            placeholder="اسم المادة"
            className={cn(field, "w-full font-semibold")}
          />
        </label>
        <label>
          <span className="mb-1 block text-[11px] text-muted-foreground">المعامل</span>
          <input
            dir="ltr"
            inputMode="decimal"
            value={subject.coefficient}
            onChange={(e) => onChange({ ...subject, coefficient: numeric(e.target.value) })}
            aria-label={`معامل ${label}`}
            aria-invalid={coefficientInvalid}
            className={cn(field, "w-full text-center", coefficientInvalid && "border-destructive")}
          />
        </label>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`حذف ${label}`}
          className="grid size-11 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-destructive"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>

      <p className="mt-3 mb-1 text-[11px] text-muted-foreground">نقط الفروض (من 20)</p>
      <div className="flex flex-wrap items-center gap-2">
        {subject.grades.map((grade, index) => {
          const invalid = grade.trim() !== "" && parseGrade(grade) === null;
          return (
            <input
              key={index}
              dir="ltr"
              inputMode="decimal"
              value={grade}
              onChange={(e) => setGrade(index, e.target.value)}
              placeholder={`ف${index + 1}`}
              aria-label={`${label}: الفرض ${index + 1}`}
              aria-invalid={invalid}
              className={cn(field, "w-16 text-center", invalid && "border-destructive")}
            />
          );
        })}
        <button
          type="button"
          onClick={() => onChange({ ...subject, grades: [...subject.grades, ""] })}
          aria-label={`إضافة فرض إلى ${label}`}
          className="grid size-11 place-items-center rounded-xl border border-dashed border-primary/40 text-primary hover:bg-primary-soft"
        >
          <Plus className="size-4" aria-hidden />
        </button>
        {subject.grades.length > 1 ? (
          <button
            type="button"
            onClick={() => onChange({ ...subject, grades: subject.grades.slice(0, -1) })}
            aria-label={`حذف آخر فرض من ${label}`}
            className="grid size-11 place-items-center rounded-xl text-muted-foreground hover:bg-muted"
          >
            <Minus className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between border-t pt-3 text-sm">
        <span className="text-muted-foreground">معدل المادة</span>
        <span className="font-display font-semibold text-primary" dir="ltr">
          {average === null ? "—" : average.toFixed(2)}
        </span>
      </div>
    </li>
  );
}
