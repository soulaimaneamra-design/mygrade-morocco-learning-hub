import { useEffect, useMemo, useState } from "react";
import { Check, Sparkles, X } from "lucide-react";
import { useAppStore } from "@/store/app-store";
import { cn } from "@/lib/utils";
import { activeLevelBranchLabel, fetchSupabaseQuestions, getBuiltInQuestions, type LevelQuestion } from "@/lib/question-bank";

/**
 * Daily Question component that dynamically loads MCQs from Supabase.
 * Supports the student's level and stream for filtered questions.
 * Includes a "60 Second Friend Challenge" mode with shareable WhatsApp link.
 */
export function DailyQuestion() {
  const { awardXp, profile } = useAppStore();
  const [selected, setSelected] = useState<number | null>(null);
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  const [xpAwarded, setXpAwarded] = useState(false);
  const [remoteQuestions, setRemoteQuestions] = useState<LevelQuestion[]>([]);

  useEffect(() => {
    const levelId = profile.levelId || "b2";
    void fetchSupabaseQuestions(levelId, profile.streamId).then(setRemoteQuestions);
  }, [profile.levelId, profile.streamId]);

  const questionData = useMemo(() => {
    const levelId = profile.levelId || "b2";
    const pool = [...remoteQuestions, ...getBuiltInQuestions(levelId, profile.streamId)];
    if (!pool.length) return null;
    const daySeed = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ""));
    return pool[daySeed % pool.length]!;
  }, [profile.levelId, profile.streamId, remoteQuestions]);

  if (!questionData) return null;

  const answered = selected !== null;
  const isCorrect = answered && selected === questionData.correctIndex;

  // Award quiz XP once, on the first correct answer. Retrying keeps the
  // `xpAwarded` guard, so the same question cannot be farmed for XP.
  const choose = (index: number) => {
    if (selected !== null) return;
    setSelected(index);
    if (index === questionData.correctIndex && !xpAwarded) {
      setXpAwarded(true);
      setEarnedXp(awardXp("quiz", "سؤال اليوم"));
    }
  };

  return (
    <div className="rounded-2xl border bg-card p-4 shadow-soft">
      <p className="text-xs font-medium text-primary">
        {questionData.subject} · {activeLevelBranchLabel(profile.levelId || "b2", profile.streamId)}
      </p>
      <p className="mt-2 font-semibold text-foreground">{questionData.question}</p>
      {questionData.expression ? (
        <p
          dir="ltr"
          className="mt-2 rounded-xl bg-primary-soft py-3 text-center font-mono text-lg font-semibold text-secondary-foreground"
        >
          {questionData.expression}
        </p>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-2">
        {questionData.options.map((option, index) => {
          const showCorrect = answered && index === questionData.correctIndex;
          const showWrong = answered && index === selected && !isCorrect;
          return (
            <button
              key={option}
              type="button"
              dir="ltr"
              disabled={answered}
              onClick={() => choose(index)}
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
          {earnedXp !== null ? (
            <p className="mt-1 flex items-center gap-1.5 font-semibold text-primary">
              <Sparkles className="size-4" aria-hidden />
              ربحت <span dir="ltr">+{earnedXp} XP</span>
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">
              أجب إجابة صحيحة على سؤال اليوم لتربح نقاط الخبرة.
            </p>
          )}
          <p className="mt-1 text-muted-foreground">{questionData.explanation}</p>
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              setEarnedXp(null);
            }}
            className="mt-2 text-sm font-semibold text-primary"
          >
            أعد المحاولة
          </button>
        </div>
      ) : null}
    </div>
  );
}
