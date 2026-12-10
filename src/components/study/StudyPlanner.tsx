import { useState, type FormEvent } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { Notice } from "@/components/shared/Notice";
import { weekDays } from "@/data/levels";
import { cn } from "@/lib/utils";
import { newId, useAppStore } from "@/store/app-store";

const field =
  "h-11 w-full rounded-xl border bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

export function StudyPlanner() {
  const { tasks, setTasks } = useAppStore();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [day, setDay] = useState(weekDays[0] ?? "");

  const addTask = (event: FormEvent) => {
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

  return (
    <div className="space-y-4">
      <form onSubmit={addTask} className="space-y-2 rounded-2xl border bg-card p-4 shadow-soft">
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

      {tasks.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">
          مخططك فارغ. أضف أول حصة مراجعة.
        </p>
      ) : (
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
                        onClick={() =>
                          setTasks((prev) =>
                            prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)),
                          )
                        }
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
      )}

      <Notice tone="backend">
        المخطط يعمل على هاتفك، لكنه لا يُحفظ ولا يرسل تنبيهات: يضيع عند إغلاق التطبيق. الحفظ
        والتذكير يتطلبان حساباً وخادماً.
      </Notice>
    </div>
  );
}
