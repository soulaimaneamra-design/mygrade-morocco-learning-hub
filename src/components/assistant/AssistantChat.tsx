import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Image as ImageIcon, PlugZap, Send, Sparkles, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Notice } from "@/components/shared/Notice";
import { assistantSuggestions } from "@/data/sample";
import { useAppStore } from "@/store/app-store";
import { useDailyImageQuota } from "@/lib/quota";

const ASSISTANT_FUNCTION = "assistant-chat";

interface ChatReply {
  id: string;
  question: string;
  answer?: string;
  error?: string;
}

/**
 * Chat connected to the `assistant-chat` Supabase Edge Function.
 * Questions are kept in the in-memory store (history across tabs) and each
 * reply comes from the server function. Until an AI gateway is configured
 * (`AI_GATEWAY_URL` / `AI_GATEWAY_KEY` in Supabase), the function reports
 * honestly that the assistant is not connected — no answers are fabricated.
 */
export function AssistantChat() {
  const { questions, setQuestions } = useAppStore();
  const quota = useDailyImageQuota();
  const [draft, setDraft] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [replies, setReplies] = useState<ChatReply[]>([]);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (replies.length > 0) endRef.current?.scrollIntoView({ block: "end" });
  }, [replies.length]);

  const toDataUrl = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }, []);

  const removeImage = () => setImage(null);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text && !image) return;
    if (image && !quota.record()) {
      return; // quota exceeded — the quota notice below explains it
    }

    const id = `${Date.now()}`;
    const question = text || "صورة مرفقة للتحليل";
    setQuestions((prev) => [...prev, question]);
    setReplies((prev) => [...prev, { id, question }]);
    setDraft("");
    setImage(null);
    setSending(true);

    try {
      const payload: { question: string; imageBase64?: string } = {
        question,
      };
      if (image) {
        payload.imageBase64 = await toDataUrl(image);
      }

      const { data, error } = await supabase.functions.invoke<{
        reply?: string | null;
        notice?: string | null;
        configured?: boolean;
        error?: string;
        message?: string;
      }>(ASSISTANT_FUNCTION, { body: payload });

      if (error) throw error;
      const result = data ?? {};
      if (result.error) {
        throw new Error(result.message || "خطأ من خدمة المساعد");
      }
      setReplies((prev) =>
        prev.map((reply) =>
          reply.id === id
            ? { ...reply, answer: result.reply ?? result.notice ?? null }
            : reply,
        ),
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "تعذّر الاتصال بالمساعد الذكي";
      setReplies((prev) =>
        prev.map((reply) =>
          reply.id === id ? { ...reply, error: message } : reply,
        ),
      );
    } finally {
      setSending(false);
    }
  };

  const hasHistory = questions.length > 0 || replies.length > 0;

  return (
    <>
      {!hasHistory ? (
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
        <div className="mt-4 space-y-3" role="log" aria-label="المحادثة">
          {replies.map((reply) => (
            <React.Fragment key={reply.id}>
              <p
                className="ms-auto w-fit max-w-[85%] rounded-2xl rounded-ee-md bg-primary px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-primary-foreground"
              >
                {reply.question}
              </p>
              {reply.error ? (
                <p
                  className="me-auto flex w-fit max-w-[85%] items-center gap-2 rounded-2xl border border-destructive bg-destructive/10 px-4 py-2.5 text-xs text-destructive"
                >
                  <PlugZap className="size-4 shrink-0" aria-hidden />
                  {reply.error}
                </p>
              ) : (
                <p
                  className={`me-auto flex w-fit max-w-[85%] items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs ${
                    reply.answer ? "bg-card text-foreground" : "border-dashed bg-background text-muted-foreground"
                  }`}
                >
                  {reply.answer ?? (
                    <>
                      <PlugZap className="size-4 shrink-0" aria-hidden />
                      يُكتب الرد…
                    </>
                  )}
                </p>
              )}
            </React.Fragment>
          ))}
          <div ref={endRef} className="h-px scroll-mb-40" />
        </div>
      )}

      <Notice className="mt-4">
        <p className="text-xs font-medium">تحليل الصور اليوم:</p>
        <p className="text-xs">
          {quota.remaining} من {quota.limit}{" "}
          {quota.exceeded
            ? "— وصلت إلى الحد اليومي، العداد يُعاد غداً"
            : "— الإرسال مع صورة يستهلك واحدة من الحصة اليومية"}
        </p>
      </Notice>

      <form
        onSubmit={send}
        className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t bg-background/95 px-4 py-2.5 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)_auto] gap-2">
          <div className="relative">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="اكتب سؤالك هنا…"
              aria-label="اكتب سؤالك"
              maxLength={500}
              disabled={sending}
              className="h-12 rounded-full border bg-card px-4 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60"
            />
            {image && (
              <button
                type="button"
                onClick={removeImage}
                aria-label="إزالة الصورة المرفقة"
                className="absolute top-2 end-2 grid size-6 place-items-center rounded-full bg-background text-muted-foreground hover:text-primary"
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
            <label
              className="absolute top-2 start-2 grid size-6 place-items-center text-muted-foreground hover:text-primary cursor-pointer disabled:opacity-40"
              aria-label="إرفاق صورة"
            >
              <ImageIcon className="size-4" aria-hidden />
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setImage(file);
                }}
              />
            </label>
          </div>
          {image && (
            <p className="col-span-2 text-xs text-muted-foreground">
              صورة مرفقة — ستُستهلك إحدى صور حصة اليوم عند الإرسال
            </p>
          )}
          <button
            type="submit"
            disabled={(!draft.trim() && !image) || sending || (image && quota.exceeded)}
            aria-label="إرسال"
            className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"
          >
            {sending ? <PlugZap className="size-5" aria-hidden /> : <Send className="size-5 -scale-x-100" aria-hidden />}
          </button>
        </div>
      </form>
    </>
  );
}
