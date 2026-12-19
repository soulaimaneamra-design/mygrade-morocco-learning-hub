import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, CircleHelp, Timer, X, Zap } from "lucide-react";
import { XP_KIND_LABELS, XP_VALUES, type GamificationState, type XpKind } from "@/lib/gamification";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/app-store";
import { activeLevelBranchLabel, fetchSupabaseQuestions, getBuiltInQuestions, type LevelQuestion } from "@/lib/question-bank";

const earnRows: { kind: XpKind; icon: typeof BookOpen; hint: string }[] = [
  { kind: "lesson", icon: BookOpen, hint: "من زر «إتمام الدرس» داخل كل درس" },
  { kind: "quiz", icon: CircleHelp, hint: "إجابة صحيحة على سؤال اليوم" },
  { kind: "challenge", icon: Timer, hint: "تحدي الـ 60 ثانية أدناه" },
  { kind: "pomodoro", icon: Zap, hint: "بعد إتمام جلسة تركيز كاملة (25 دقيقة)" },
];

interface ChallengesCardProps {
  gamification: GamificationState;
  /** Credit XP for an activity; returns the amount actually credited. */
  onAward: (kind: XpKind, label?: string) => number;
}

/**
 * How XP is earned, the recent XP history, and the 60-second challenge:
 * 5 questions against the clock, each correct answer grants quiz XP and a
 * completed run grants challenge XP.
 */
export function ChallengesCard({ gamification, onAward }: ChallengesCardProps) {
  const { profile } = useAppStore();
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const timerRef = useRef<number | null>(null);
  const [questions, setQuestions] = useState<LevelQuestion[]>(() =>
    getBuiltInQuestions(profile.levelId || "b2", profile.streamId),
  );

  useEffect(() => {
    const levelId = profile.levelId || "b2";
    const streamId = profile.streamId;
    void fetchSupabaseQuestions(levelId, streamId).then((remote) => {
      setQuestions([...remote, ...getBuiltInQuestions(levelId, streamId)]);
    });
  }, [profile.levelId, profile.streamId]);
  const current = questions[index % questions.length] ?? getBuiltInQuestions(profile.levelId || "b2", profile.streamId)[0]!;
  const answered = selected !== null;
  const isCorrect = answered && selected === current.correctIndex;

  useEffect(() => {
    if (phase !== "running") return;
    timerRef.current = window.setInterval(() => {
      setSecondsLeft((left) => {
        if (left <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setPhase("done");
          return 0;
        }
        return left - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [phase]);

  const start = () => {
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setSecondsLeft(60);
    setPhase("running");
  };

  const answer = (optionIndex: number) => {
    if (answered || phase !== "running") return;
    setSelected(optionIndex);
    if (optionIndex === current.correctIndex) {
      setCorrectCount((count) => count + 1);
      onAward("quiz", `تحدي 60 ثانية — ${current.subject}`);
    }
  };

  const next = () => {
    if (index >= 4) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      onAward("challenge", "إتمام تحدي الـ 60 ثانية");
      setPhase("done");
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
  };

  return (
    <section className="space-y-4" aria-labelledby="challenges-title">
      <div className="rounded-2xl border bg-card p-4 shadow-soft">
        <h3 id="challenges-title" className="text-base font-semibold">
          كيف تربح نقاط الخبرة؟
        </h3>
        <ul className="mt-3 space-y-2">
          {earnRows.map(({ kind, icon: Icon, hint }) => (
            <li key={kind} className="flex items-center gap-2.5 text-sm">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{XP_KIND_LABELS[kind]}</span>
                <span className="block truncate text-xs text-muted-foreground">{hint}</span>
              </span>
              <span
                className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold"
                dir="ltr"
              >
                +{XP_VALUES[kind]} XP
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          أعضاء Pro يحصلون على ضعف النقاط (×2) مع شارة VIP الذهبية بجانب أسمائهم.
        </p>
      </div>

      <div className="rounded-2xl border bg-card p-4 shadow-soft">
        <div className="flex items-center gap-2">
          <Timer className="size-5 text-primary" aria-hidden />
          <h3 className="text-base font-semibold">تحدي الـ 60 ثانية</h3>
          <span className="rounded-full bg-primary-soft px-2 py-1 text-[11px] font-semibold text-primary">
            {activeLevelBranchLabel(profile.levelId || "b2", profile.streamId)}
          </span>
        </div>

        {phase === "idle" ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              5 أسئلة سريعة في 60 ثانية. كل إجابة صحيحة تمنحك نقاط اختبار، وإتمام التحدي يمنحك نقاط
              التحدي.
            </p>
            <button
              type="button"
              onClick={start}
              className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <Timer className="size-4" aria-hidden />
              ابدأ التحدي
            </button>
          </>
        ) : null}

        {phase === "running" ? (
          <div className="mt-3" role="status">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">
                السؤال <span dir="ltr">{index + 1}/5</span>
              </span>
              <span
                className={cn(
                  "font-display font-semibold",
                  secondsLeft <= 10 ? "text-destructive" : "text-primary",
                )}
                dir="ltr"
                aria-label={`تبقّى ${secondsLeft} ثانية`}
              >
                {secondsLeft}s
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className="h-full rounded-full bg-primary transition-all duration-1000"
                style={{ width: `${(secondsLeft / 60) * 100}%` }}
              />
            </div>

            <p className="mt-3 text-xs font-medium text-primary">{current.subject}</p>
            <p className="mt-1 font-semibold">{current.question}</p>
            {current.expression ? (
              <p
                dir="ltr"
                className="mt-2 rounded-xl bg-primary-soft py-3 text-center font-mono text-lg font-semibold text-secondary-foreground"
              >
                {current.expression}
              </p>
            ) : null}

            <div className="mt-3 grid grid-cols-2 gap-2">
              {current.options.map((option, optionIndex) => {
                const showCorrect = answered && optionIndex === current.correctIndex;
                const showWrong = answered && optionIndex === selected && !isCorrect;
                return (
                  <button
                    key={option}
                    type="button"
                    dir="ltr"
                    disabled={answered}
                    onClick={() => answer(optionIndex)}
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
              <button
                type="button"
                onClick={next}
                className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                {index >= 4 ? "إنهاء التحدي" : "السؤال التالي"}
              </button>
            ) : null}
          </div>
        ) : null}

        {phase === "done" ? (
          <div className="mt-3 text-center" role="status">
            <p className="font-display text-3xl font-semibold text-primary" dir="ltr">
              {correctCount}/5
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {secondsLeft <= 0 ? "انتهى الوقت!" : "أكملت التحدي!"} إجابات صحيحة: {correctCount} من
              5.
            </p>
            <button
              type="button"
              onClick={start}
              className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <Timer className="size-4" aria-hidden />
              العب مرة أخرى
            </button>
          </div>
        ) : null}
      </div>

      <div className="rounded-2xl border bg-card p-4 shadow-soft">
        <h3 className="text-base font-semibold">آخر النقاط المأخوذة</h3>
        {gamification.events.length === 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            لا نقاط بعد. أكمل درساً أو اختباراً أو جلسة تركيز وستظهر هنا.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {[...gamification.events]
              .slice(-5)
              .reverse()
              .map((event) => (
                <li key={event.id} className="flex items-center gap-2 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">
                      {XP_KIND_LABELS[event.kind]}
                      {event.label ? (
                        <span className="text-muted-foreground"> — {event.label}</span>
                      ) : null}
                    </span>
                    <span className="block text-[11px] text-muted-foreground">
                      {new Date(event.at).toLocaleString("ar", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold text-primary" dir="ltr">
                    +{event.amount} XP
                  </span>
                  {event.boosted ? (
                    <span
                      className="shrink-0 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-amber-950"
                      dir="ltr"
                    >
                      ×2
                    </span>
                  ) : null}
                </li>
              ))}
          </ul>
        )}
      </div>
    </section>
  );
}
