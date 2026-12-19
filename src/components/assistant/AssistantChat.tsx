import React, { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Image as ImageIcon, PlugZap, Send, Sparkles, X } from "lucide-react";
import { Notice } from "@/components/shared/Notice";
import { assistantSuggestions } from "@/data/sample";
import { useAppStore } from "@/store/app-store";
import { useDailyImageQuota } from "@/lib/quota";
import { useLanguage } from "@/store/language-store";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";

/** Quick action pills translated for the assistant suggestions bar. */
const quickActionPills = {
  ar: ["شرح درس", "حل تمرين", "اختبار مراجعة"],
  fr: ["Expliquer le cours", "Résoudre l'exercice", "Test de révision"],
  en: ["Explain the lesson", "Solve the exercise", "Review test"],
};

interface ChatReply {
  id: string;
  question: string;
  answer?: string;
  error?: string;
}

export function AssistantChat() {
  return (
    <ErrorBoundary>
      <AssistantChatContent />
    </ErrorBoundary>
  );
}

function AssistantChatContent() {
  const { questions, setQuestions, profile } = useAppStore();
  const quota = useDailyImageQuota();
  const { direction, language, t } = useLanguage();
  const [draft, setDraft] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [replies, setReplies] = useState<ChatReply[]>([]);
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<"ar" | "fr" | "en">(language);

  useEffect(() => {
    setSelectedLanguage(language);
  }, [language]);

  // On mount, if there are questions but no replies, 
  // we might want to auto-trigger the last one if it was just added.
  useEffect(() => {
    if (questions.length > 0 && replies.length === 0 && !sending) {
      const lastQuestion = questions[questions.length - 1];
      // We'll populate replies with previous questions as "history" 
      // but only the last one will be "active" for now if needed.
      // For simplicity, let's just trigger the send for the last one 
      // if it hasn't been answered in this session.
      const history = questions.slice(0, -1).map((q, i) => ({
        id: `hist-${i}`,
        question: q,
        answer: t("assistant.previousQuestion"),
      }));
      setReplies([...history]);
      
      // Send the last one
      performSend(lastQuestion);
    }
  }, []);

  useEffect(() => {
    if (replies.length > 0) endRef.current?.scrollIntoView({ block: "end" });
  }, [replies.length]);

  const gradeLevel = profile?.levelId || undefined;
  const stream = profile?.streamId || undefined;

  const performSend = async (text: string) => {
    const id = String(Date.now());
    setReplies((prev) => [...prev, { id, question: text }]);
    setSending(true);

    try {
      const payload: { question: string; gradeLevel?: string; stream?: string; language?: "ar" | "fr" | "en" } = { question: text };
      if (gradeLevel) payload.gradeLevel = gradeLevel;
      if (stream) payload.stream = stream;
      payload.language = selectedLanguage;

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = (await response.json().catch(() => null)) as
        | { reply?: string | null; error?: string }
        | null;

      if (!response.ok || !result || result.error || typeof result.reply !== "string") {
        throw new Error(
          result?.error || "حدث خطأ في استعلام المساعد، حاول مرة أخرى",
        );
      }
      setReplies((prev) =>
        prev.map((reply) =>
          reply.id === id ? { ...reply, answer: result.reply ?? undefined } : reply,
        ),
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "تعذّر الاتصال بالمساعد الذكي";
      setReplies((prev) =>
        prev.map((reply) => (reply.id === id ? { ...reply, error: message } : reply)),
      );
    } finally {
      setSending(false);
    }
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text && !image) return;
    
    if (image && !quota.record()) {
      return;
    }

    const question = text || t("assistant.attachedImage");
    setQuestions((prev) => [...prev, question]);
    setDraft("");
    setImage(null);
    
    await performSend(question);
  };

  const hasHistory = questions.length > 0 || replies.length > 0;

  const pills = quickActionPills[selectedLanguage].map((pillText) => (
    <button key={pillText} type="button" onClick={() => setDraft(pillText)} className="rounded-full border bg-background px-3 py-2 text-xs font-medium hover:border-primary hover:bg-primary-soft">
      {pillText}
    </button>
  ));

  return (
    <>
      {!hasHistory ? (
        <div className="rounded-2xl border bg-card p-5 text-center shadow-soft">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary-soft text-primary">
            <Sparkles className="size-6" aria-hidden />
          </span>
          <p className="mt-3 font-semibold">{t("assistant.greeting")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("assistant.examples")}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {pills}
            {assistantSuggestions.map((suggestion) => (
              <button key={suggestion} type="button" onClick={() => setDraft(suggestion)} className="rounded-full border bg-background px-3 py-2 text-xs font-medium hover:border-primary hover:bg-primary-soft">
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3" role="log" aria-label="المحادثة">
          {replies.map((reply) => (
            <React.Fragment key={reply.id}>
              <div className="flex flex-col space-y-2">
                <p className="ms-auto w-fit max-w-[85%] rounded-2xl rounded-ee-md bg-primary px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-primary-foreground">
                  {reply.question}
                </p>
                {reply.error ? (
                  <p className="me-auto flex w-fit max-w-[85%] items-center gap-2 rounded-2xl border border-destructive bg-destructive/10 px-4 py-2.5 text-xs text-destructive">
                    <PlugZap className="size-4 shrink-0" aria-hidden />
                    {reply.error}
                  </p>
                ) : (
                  <div className={`me-auto w-fit max-w-[85%] rounded-2xl rounded-ss-md px-4 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap ${
                    reply.answer ? "bg-card text-foreground shadow-soft border" : "border-dashed border-2 bg-background text-muted-foreground animate-pulse"
                  }`}>
                    {reply.answer ?? (
                      <div className="flex items-center gap-2">
                        <Sparkles className="size-4 animate-spin-slow" />
                        <span>{t("assistant.thinking")}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </React.Fragment>
          ))}
          <div ref={endRef} className="h-px scroll-mb-40" />
        </div>
      )}

      <Notice className="mt-4">
        <p className="text-xs font-medium">
          {t("assistant.imageQuota")}:
        </p>
        <p className="text-xs">
          {quota.remaining} / {quota.limit} — {t("assistant.imageQuotaDetail")}
        </p>
      </Notice>

      <form onSubmit={send} className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t bg-background/95 px-4 py-2.5 backdrop-blur-md">
        <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)_auto] gap-2">
          <div className="relative">
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t("assistant.placeholder")} aria-label={t("assistant.placeholder")} maxLength={500} disabled={sending} className="h-12 rounded-full border bg-card px-4 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60" />
            {image && (
              <button type="button" onClick={removeImage} aria-label="إزالة الصورة المرفقة" className="absolute top-2 end-2 grid size-6 place-items-center rounded-full bg-background text-muted-foreground hover:text-primary">
                <X className="size-4" aria-hidden />
              </button>
            )}
            <label className="absolute top-2 start-2 grid size-6 place-items-center text-muted-foreground hover:text-primary cursor-pointer disabled:opacity-40" aria-label="إرفاق صورة">
              <ImageIcon className="size-4" aria-hidden />
              <input type="file" accept="image/*" hidden onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setImage(file);
              }} />
            </label>
          </div>
          {image && (
            <p className="col-span-2 text-xs text-muted-foreground">
              صورة مرفقة — ستُستهلك إحدى صور حصة اليوم عند الإرسال
            </p>
          )}
          <button type="submit" disabled={(!draft.trim() && !image) || sending || (image && quota.exceeded)} aria-label="إرسال" className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-50">
            {sending ? <PlugZap className="size-5" aria-hidden /> : <Send className="size-5 -scale-x-100" aria-hidden />}
          </button>
        </div>
      </form>
    </>
  );
}
