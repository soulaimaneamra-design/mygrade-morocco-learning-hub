import { useState } from "react";
import { Check, X } from "lucide-react";
import type { DailyQuestionData } from "@/data/sample";
import { cn } from "@/lib/utils";

/** Answering works on the device. A new question every day needs a question bank on a server. */
export function DailyQuestion({ data }: { data: DailyQuestionData }) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const isCorrect = selected === data.correctIndex;

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft">
      <p className="text-xs font-medium text-primary">
        {data.subject} · {data.level}
      </p>
      <p className="mt-2 font-semibold text-foreground">{data.question}</p>
      {data.expression ? (
        <p
          dir="ltr"
          className="mt-2 rounded-xl bg-primary-soft py-3 text-center font-mono text-lg font-semibold text-secondary-foreground"
        >
          {data.expression}
        </p>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-2">
        {data.options.map((option, index) => {
          const showCorrect = answered && index === data.correctIndex;
          const showWrong = answered && index === selected && !isCorrect;
          return (
            <button
              key={option}
              type="button"
              dir="ltr"
              disabled={answered}
              onClick={() => setSelected(index)}
              className={cn(
                "flex h-12 items-center justify-center gap-2 rounded-xl border font-mono text-sm font-semibold transition-colors outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
                !answered && "bg-background hover:border-primary hover:bg-primary-soft",
                showCorrect && "border-success bg-success text-success-foreground",
                showWrong && "border-destructive bg-destructive text-destructive-foreground",
                answered && !showCorrect && !showWrong && "opacity-50",
              )}
            >
              {showCorrect ? <Check className="size-4" aria-hidden /> : null}
              {showWrong ? <X className="size-4" aria-hidden /> : null}
              {option}
            </button>
          );
        })}
      </div>

      {answered ? (
        <div className="mt-3 rounded-xl bg-muted p-3 text-sm leading-relaxed" role="status">
          <p className="font-semibold">{isCorrect ? "إجابة صحيحة، أحسنت!" : "إجابة غير صحيحة"}</p>
          <p className="mt-1 text-muted-foreground">{data.explanation}</p>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mt-2 text-sm font-semibold text-primary"
          >
            أعد المحاولة
          </button>
        </div>
      ) : null}
    </div>
  );
}
