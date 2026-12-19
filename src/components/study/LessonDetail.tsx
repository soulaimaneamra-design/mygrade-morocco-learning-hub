import { useEffect, useRef, useState } from "react";
import { Check, CirclePlay, Square } from "lucide-react";
import type { LibraryItem, LessonContent } from "@/data/sample";
import { XP_VALUES } from "@/lib/gamification";
import { useAppStore } from "@/store/app-store";
import { useLanguage } from "@/store/language-store";
import { useNavigate } from "@tanstack/react-router";


/** Quick actions under the lesson, mirroring the assistant's suggestion pills. */
const quickActionPills = {
  ar: ["شرح درس", "حل تمرين", "اختبار مراجعة"],
  fr: ["Expliquer le cours", "Résoudre l'exercice", "Test de révision"],
  en: ["Explain the lesson", "Solve the exercise", "Review test"],
} as const;

const POMODORO_SECONDS = 25 * 60;

const fallbackContent: LessonContent = {
  definitions: "تعريفات الدرس",
  rules: "قواعد الدرس",
  solvedExamples: "أمثلة محلولة",
};

export function LessonDetail({ lesson }: { lesson: LibraryItem & { content?: LessonContent } }) {
  const { isPro, awardXp, setQuestions } = useAppStore();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [completed, setCompleted] = useState(false);
  const [credited, setCredited] = useState<number | null>(null);
  const [pomodoroActive, setPomodoroActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(POMODORO_SECONDS);
  const [pomoCredited, setPomoCredited] = useState<number | null>(null);
  const pomoTimer = useRef<number | null>(null);
  const pomoFiredRef = useRef(false);

  // MyGrade Pro comes from the shared store (earned days / XP redemption),
  // not from a simulated profile check.
  const content = lesson.content ?? fallbackContent;

  // 25-minute focus countdown; completing a session awards Pomodoro XP once.
  useEffect(() => {
    if (!pomodoroActive) return;
    pomoTimer.current = window.setInterval(() => {
      setSecondsLeft((left) => {
        if (left <= 1) {
          if (pomoTimer.current) window.clearInterval(pomoTimer.current);
          setPomodoroActive(false);
          setSecondsLeft(POMODORO_SECONDS);
          // Guard against StrictMode double-invoking the updater.
          if (!pomoFiredRef.current) {
            pomoFiredRef.current = true;
            setPomoCredited(awardXp("pomodoro", lesson.title));
          }
          return POMODORO_SECONDS;
        }
        return left - 1;
      });
    }, 1000);
    return () => {
      if (pomoTimer.current) window.clearInterval(pomoTimer.current);
    };
    // awardXp is stable; re-running on toggle is enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pomodoroActive]);

  const handleExplain = () => {
    const question = `اشرح لي درس: ${lesson.title}\n${content.definitions}\n${content.rules}\n${content.solvedExamples}`;
    setQuestions((prev) => [...prev, question]);
    navigate({ to: "/assistant" });
  };

  const handlePDF = () => {
    if (!isPro) {
      alert("معاينة الملخص أونلاين للمستخدمين المجانيين. فعّل Pro لتنزيل PDF.");
      return;
    }
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("تعذّر فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة ثم حاول مرة أخرى.");
      return;
    }
    printWindow.document.write(
      `<html dir="rtl" lang="ar"><head><meta charset="UTF-8" /><title>ملخص درس: ${lesson.title}</title><style>@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.no-print{display:none}}body{font-family:sans-serif;direction:rtl}.summary{padding:20px}h1{text-align:center}</style></head><body><div class="summary"><h1>ملخص درس: ${lesson.title}</h1><p>تعريفات: ${content.definitions}</p><p>قواعد: ${content.rules}</p><p>أمثلة: ${content.solvedExamples}</p><button class="no-print" onclick="window.print()">طباعة</button><button class="no-print" onclick="window.close()">إغلاق</button></div></body></html>`,
    );
    printWindow.document.close();
  };

  const handleComplete = () => {
    // Award lesson XP once per lesson (2x while Pro is active).
    if (completed) return;
    setCompleted(true);
    setCredited(awardXp("lesson", lesson.title));
  };

  const handleAudio = () => {
    const lang = language === "fr" ? "fr-FR" : language === "en" ? "en-US" : "ar-SA";
    const utterance = new SpeechSynthesisUtterance(`${content.definitions} ${content.rules}`);
    utterance.lang = lang;
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  };

  const togglePomodoro = () => {
    if (pomodoroActive) {
      setPomodoroActive(false);
      setSecondsLeft(POMODORO_SECONDS);
    } else {
      pomoFiredRef.current = false;
      setPomoCredited(null);
      setSecondsLeft(POMODORO_SECONDS);
      setPomodoroActive(true);
    }
  };

  const pomodoroLabel = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  const quickActions = quickActionPills[language].map((pill: string) => (
    <button
      key={pill}
      type="button"
      onClick={() => {
        setQuestions((prev) => [...prev, `${pill} — ${lesson.title}`]);
        navigate({ to: "/assistant" });
      }}
      className="mx-2 rounded-xl border bg-primary px-4 py-2 text-sm font-medium text-primary-foreground outline-hidden hover:bg-primary-soft focus-visible:ring-3 focus-visible:ring-ring/40"
    >
      {pill}
    </button>
  ));

  return (
    <div className="mx-auto min-h-screen max-w-4xl space-y-6 bg-card p-6 pb-28">
      <header className="border-b pb-4">
        <h1 className="text-2xl font-bold">{lesson.title}</h1>
        <p className="text-muted-foreground">{lesson.subject}</p>
      </header>
      <section>
        <h2 className="mb-4 text-xl font-semibold">تعريفات</h2>
        <p className="text-lg leading-relaxed">{content.definitions}</p>
      </section>
      <section>
        <h2 className="mb-4 text-xl font-semibold">القواعد</h2>
        <p className="whitespace-pre-line text-lg leading-relaxed">{content.rules}</p>
      </section>
      <section>
        <h2 className="mb-4 text-xl font-semibold">أمثلة محلولة</h2>
        <p className="whitespace-pre-line text-lg leading-relaxed">{content.solvedExamples}</p>
      </section>
      <div>
        <h3 className="mb-3 text-base font-medium">إجراءات سريعة</h3>
        <div className="flex gap-2" dir="rtl">
          {quickActions}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handlePDF}
          className="col-span-2 rounded-xl border bg-primary px-6 py-3 text-lg font-medium text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {isPro ? "تحميل ملخص الدرس PDF" : "معاينة الملخص أونلاين"}
        </button>
        <button
          type="button"
          onClick={handleExplain}
          className="rounded-xl border bg-primary px-6 py-3 text-lg font-medium text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          اشرح لي بالمساعد الذكي
        </button>
        <button
          type="button"
          onClick={handleComplete}
          disabled={completed}
          aria-pressed={completed}
          className="flex items-center justify-center gap-2 rounded-xl border bg-success px-6 py-3 text-lg font-medium text-success-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60"
        >
          {completed ? (
            <>
              <Check className="size-5" aria-hidden /> تم الإتمام
            </>
          ) : (
            <>
              إتمام الدرس <span dir="ltr">(+{XP_VALUES.lesson} XP)</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleAudio}
          className="col-span-2 rounded-xl border bg-info px-6 py-3 text-lg font-medium text-info-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 lg:col-span-1"
        >
          الاستماع للدرس صوتياً
        </button>
        <button
          type="button"
          onClick={togglePomodoro}
          aria-pressed={pomodoroActive}
          className="col-span-2 flex items-center justify-center gap-2 rounded-xl border bg-primary-soft px-6 py-3 text-lg font-medium text-secondary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 lg:col-span-1"
        >
          {pomodoroActive ? (
            <>
              <Square className="size-5" aria-hidden /> إنهاء جلسة التركيز
            </>
          ) : (
            <>
              <CirclePlay className="size-5" aria-hidden /> بدء جلسة تركيز (25 دقيقة) — +
              {XP_VALUES.pomodoro} XP
            </>
          )}
        </button>
      </div>
      {completed && credited !== null ? (
        <p
          className="rounded-xl bg-primary-soft p-3 text-center text-sm font-semibold text-primary"
          role="status"
        >
          ربحت <span dir="ltr">+{credited} XP</span> عن إتمام هذا الدرس.
        </p>
      ) : null}
      {pomodoroActive ? (
        <div className="rounded-xl bg-primary/10 p-4 text-center" role="timer" aria-live="polite">
          <p className="font-display text-3xl font-bold" id="pomodoro-count" dir="ltr">
            {pomodoroLabel}
          </p>
          <p className="text-sm">الوقت المتبقي للجلسة</p>
        </div>
      ) : null}
      {!pomodoroActive && pomoCredited !== null ? (
        <p
          className="rounded-xl bg-primary-soft p-3 text-center text-sm font-semibold text-primary"
          role="status"
        >
          أكملت جلسة التركيز! ربحت <span dir="ltr">+{pomoCredited} XP</span>.
        </p>
      ) : null}
    </div>
  );
}
