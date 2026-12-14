import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { Notice } from "@/components/shared/Notice";
import { weekDays } from "@/data/levels";
import { XP_VALUES } from "@/lib/gamification";
import { cn } from "@/lib/utils";
import { newId, useAppStore } from "@/store/app-store";

const POMODORO_SECONDS = 25 * 60;

const field =
  "h-11 w-full rounded-xl border bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

export function StudyPlanner() {
  const { tasks, setTasks, subjects, awardXp } = useAppStore();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [day, setDay] = useState(weekDays[0] ?? "");
  const [pomodoroActive, setPomodoroActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(POMODORO_SECONDS);
  const [pomoCredited, setPomoCredited] = useState<number | null>(null);
  const pomoFiredRef = useRef(false);

  const handleAddTask = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setTasks((prev) => [
      ...prev,
      { id: newId(), title: trimmed, subject: subject.trim(), day, done: false },
    ]);
    setTitle("");
    setSubject("");
  };

  const days = weekDays.filter((d) => tasks.some((t) => t.day === d));
  const doneCount = tasks.filter((t) => t.done).length;

  // Calculate subject coefficients for AI prioritization
  const subjectCoefficients = subjects
    .map((s) => ({
      id: s.id,
      name: s.name,
      coefficient: parseInt(s.coefficient || "0"),
    }))
    .sort((a, b) => b.coefficient - a.coefficient);

  // 25-minute focus countdown; completing a session awards Pomodoro XP.
  useEffect(() => {
    if (!pomodoroActive) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((left) => {
        if (left <= 1) {
          window.clearInterval(timer);
          setPomodoroActive(false);
          setSecondsLeft(POMODORO_SECONDS);
          // Guard against StrictMode double-invoking the updater.
          if (!pomoFiredRef.current) {
            pomoFiredRef.current = true;
            setPomoCredited(awardXp("pomodoro", "جلسة تركيز (Pomodoro)"));
          }
          return POMODORO_SECONDS;
        }
        return left - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // awardXp is stable; re-running on toggle is enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pomodoroActive]);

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

  const generateAIReviewPlan = () => {
    const prioritizedSubjects = subjectCoefficients
      .slice(0, 3)
      .map((s) => `${s.name} (معامل ${s.coefficient})`)
      .join(", ");

    const question = `أنشئ برنامج مراجعة أسبوعي للمواد: ${prioritizedSubjects}\nركز على المواد ذات المعامل الأعلى أولاً، وادمج حل تمارين ومراجعة قواعد.\nاستخدم الأسلوب المبسط للمغاربة من الابتدائي إلى الباكالوريا.`;

    // Simulate calling the edge function
    alert(`سيتم generation خطة مراجعة بالذكاء الاصطناعي للمaterials: ${question}`);
  };

  const handleCompleteTask = (taskId: string) => {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)));
  };

  const renderTasks = () => {
    if (tasks.length === 0) {
      return (
        <p className="rounded-2xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
          مخططك فارغ. أضف أول حصة مراجعة.
        </p>
      );
    }

    return (
      <>
        <p className="text-sm text-muted-foreground">
          أنجزت {doneCount} من {tasks.length}
        </p>
        {days.map((d) => (
          <section key={d}>
            <h3 className="mb-2 text-sm font-semibold text-primary">{d}</h3>
            <ul className="space-y-2">
              {tasks
                .filter((t) => t.day === d)
                .map((task) => (
                  <li
                    key={task.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft"
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={task.done}
                      aria-label={`تم إنجاز: ${task.title}`}
                      onClick={() => handleCompleteTask(task.id)}
                      className={cn(
                        "grid size-7 place-items-center rounded-full border-2 border-primary/40",
                        task.done && "border-primary bg-primary text-primary-foreground",
                      )}
                    >
                      {task.done ? <Check className="size-4" aria-hidden /> : null}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "truncate text-sm font-semibold",
                          task.done && "text-muted-foreground line-through",
                        )}
                      >
                        {task.title}
                      </p>
                      {task.subject ? (
                        <p className="truncate text-xs text-muted-foreground">{task.subject}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      aria-label={`حذف: ${task.title}`}
                      onClick={() => setTasks((prev) => prev.filter((t) => t.id !== task.id))}
                      className="grid size-9 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-destructive"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </>
    );
  };

  return (
    <div className="space-y-4">
      {/* AI Review Plan Generator Button */}
      <div className="mb-4">
        <button
          onClick={generateAIReviewPlan}
          className="w-full rounded-xl border bg-primary px-4 py-3 text-lg font-medium text-primary-foreground hover:bg-primary-soft"
        >
          أنشئ برنامج مراجعة بالذكاء الاصطناعي
        </button>
      </div>

      {/* Pomodoro Timer Section */}
      <div>
        <button
          type="button"
          onClick={togglePomodoro}
          aria-pressed={pomodoroActive}
          className="w-full rounded-xl border bg-secondary px-4 py-3 text-lg font-medium text-secondary-foreground hover:bg-secondary/90 outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {pomodoroActive
            ? "إنهاء جلسة التركيز"
            : `بدء جلسة تركيز (25 دقيقة) — +${XP_VALUES.pomodoro} XP`}
        </button>
        {pomodoroActive ? (
          <div
            className="mt-4 rounded-xl bg-primary/10 p-4 text-center"
            role="timer"
            aria-live="polite"
          >
            <p className="font-display text-3xl font-bold" dir="ltr">
              {pomodoroLabel}
            </p>
            <p className="text-sm text-muted-foreground">خذ استراحة 5 دقائق بعد كل 25 دقيقة</p>
          </div>
        ) : null}
        {!pomodoroActive && pomoCredited !== null ? (
          <p
            className="mt-3 rounded-xl bg-primary-soft p-3 text-center text-sm font-semibold text-primary"
            role="status"
          >
            أكملت جلسة التركيز! ربحت <span dir="ltr">+{pomoCredited} XP</span>.
          </p>
        ) : null}
      </div>

      <form
        onSubmit={handleAddTask}
        className="space-y-2 rounded-2xl border bg-card p-4 shadow-soft"
      >
        <label className="block">
          <span className="mb-1 block text-[11px] text-muted-foreground">ماذا ستراجع؟</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: تمارين المعادلات"
            maxLength={80}
            className={field}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block min-w-0">
            <span className="mb-1 block text-[11px] text-muted-foreground">المادة (اختياري)</span>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="الرياضيات"
              maxLength={40}
              className={field}
            />
          </label>
          <label className="block min-w-0">
            <span className="mb-1 block text-[11px] text-muted-foreground">اليوم</span>
            <select value={day} onChange={(e) => setDay(e.target.value)} className={field}>
              {weekDays.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="submit"
          disabled={!title.trim()}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden />
          إضافة إلى المخطط
        </button>
      </form>

      {renderTasks()}

      <Notice tone="backend">
        يتيح لك المخطط تنظيم الجلسات، لكنه لا يحفظ البيانات مؤقتاً: تضيع عند إغلاق التطبيق. الحفظ
        والتذكير يتطلبان حساباً وخادماً.
      </Notice>
    </div>
  );
}
