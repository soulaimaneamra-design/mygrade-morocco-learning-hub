import { useEffect, useRef, useState, type FormEvent } from "react";
import { PlugZap, Send, Sparkles } from "lucide-react";
import { Notice } from "@/components/shared/Notice";
import { assistantSuggestions } from "@/data/sample";
import { useAppStore } from "@/store/app-store";

/**
 * Chat interface only. No AI service is connected, so questions are shown but never answered.
 * To connect one later: send `questions` to a server function and render its replies here.
 */
export function AssistantChat() {
  const { questions, setQuestions } = useAppStore();
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (questions.length > 0) endRef.current?.scrollIntoView({ block: "end" });
  }, [questions.length]);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setQuestions((prev) => [...prev, text]);
    setDraft("");
  };

  return (
    <>
      <Notice tone="backend">
        الذكاء الاصطناعي غير موصول بعد. هذه واجهة المحادثة فقط: يمكنك كتابة سؤالك، لكن لن يصلك أي
        رد حتى يُربط المساعد بخادم.
      </Notice>

      <div className="mt-4 space-y-3" role="log" aria-label="المحادثة">
        {questions.length === 0 ? (
          <div className="rounded-2xl border bg-card p-5 text-center shadow-soft">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
              <Sparkles className="size-6" aria-hidden />
            </span>
            <p className="mt-3 font-semibold">بماذا تريد أن أساعدك؟</p>
            <p className="mt-1 text-xs text-muted-foreground">أمثلة لأسئلة يمكنك كتابتها:</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {assistantSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setDraft(suggestion)}
                  className="rounded-full border bg-background px-3 py-2 text-xs font-medium hover:border-primary hover:bg-primary-soft"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {questions.map((text, index) => (
              <p
                key={index}
                className="ms-auto w-fit max-w-[85%] rounded-2xl rounded-ee-md bg-primary px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-primary-foreground"
              >
                {text}
              </p>
            ))}
            <p
              role="status"
              className="me-auto flex w-fit max-w-[85%] items-center gap-2 rounded-2xl border border-dashed bg-card px-4 py-2.5 text-xs text-muted-foreground"
            >
              <PlugZap className="size-4 shrink-0" aria-hidden />
              لا يوجد رد: المساعد غير موصول بعد.
            </p>
          </>
        )}
        <div ref={endRef} className="h-px scroll-mb-40" />
      </div>

      <form
        onSubmit={send}
        className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t bg-background/95 px-4 py-2.5 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="اكتب سؤالك هنا…"
            aria-label="اكتب سؤالك"
            maxLength={500}
            className="h-12 rounded-full border bg-card px-4 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="إرسال"
            className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"
          >
            <Send className="size-5 -scale-x-100" aria-hidden />
          </button>
        </div>
      </form>
    </>
  );
}
