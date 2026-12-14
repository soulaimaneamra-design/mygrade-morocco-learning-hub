import { useState } from "react";
import { Bug, Lightbulb, MessageSquareHeart, Send, Star } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Notice } from "@/components/shared/Notice";
import { submitFeedback, type FeedbackKind } from "@/lib/pro";
import { cn } from "@/lib/utils";

const field =
  "w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

const kinds: { id: FeedbackKind; label: string; icon: typeof MessageSquareHeart }[] = [
  { id: "feedback", label: "رأي عام", icon: MessageSquareHeart },
  { id: "bug", label: "بلاغ عن خطأ", icon: Bug },
  { id: "idea", label: "اقتراح", icon: Lightbulb },
];

/**
 * Student Feedback / Bug Report modal → saved directly to the Supabase
 * `feedback` table. Honest failure state when the table is not ready yet.
 */
export function FeedbackModal() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FeedbackKind>("feedback");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async () => {
    setError(null);
    if (message.trim().length < 3) {
      setError("اكتب رسالتك أولاً (3 أحرف على الأقل).");
      return;
    }
    setBusy(true);
    try {
      const ok = await submitFeedback({ kind, message, rating });
      if (!ok) {
        setError("تعذّر إرسال الملاحظة إلى الخادم الآن. إن استمر الأمر، فجدول feedback لم يُهيَّأ بعد في Supabase.");
        return;
      }
      setDone(true);
      setMessage("");
      setRating(null);
      setKind("feedback");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setError(null);
          setDone(false);
        }
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border bg-background text-sm font-semibold outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <MessageSquareHeart className="size-4 text-primary" aria-hidden />
          أرسل ملاحظة أو بلّغ عن خطأ
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>ملاحظات التلاميذ</DialogTitle>
          <DialogDescription>
            رأي، خطأ لاحظته، أو اقتراح لتطوير MyGrade — تُحفظ ملاحظتك مباشرة في جدول feedback.
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <div className="space-y-3">
            <p className="rounded-xl bg-primary-soft p-3 text-sm leading-relaxed text-secondary-foreground" role="status">
              شكراً لك! وصلتنا ملاحظتك وحُفظت في الخادم.
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex h-11 w-full items-center justify-center rounded-xl bg-primary font-semibold text-primary-foreground"
            >
              إغلاق
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
            className="space-y-3"
          >
            <div role="radiogroup" aria-label="نوع الملاحظة" className="grid grid-cols-3 gap-2">
              {kinds.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={kind === id}
                  onClick={() => setKind(id)}
                  className={cn(
                    "flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-medium outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
                    kind === id ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </button>
              ))}
            </div>

            <div>
              <span className="mb-1 block text-[11px] text-muted-foreground">تقييمك للتطبيق (اختياري)</span>
              <div className="flex gap-1" role="radiogroup" aria-label="التقييم">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={`${value} من 5`}
                    onClick={() => setRating(rating === value ? null : value)}
                    className="grid size-10 place-items-center rounded-xl border outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    <Star
                      className={cn(
                        "size-5",
                        rating !== null && value <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground",
                      )}
                      aria-hidden
                    />
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-[11px] text-muted-foreground">رسالتك</span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder={kind === "bug" ? "صف الخطأ والخطوات التي أدّت إليه…" : "اكتب ملاحظتك أو اقتراحك…"}
                className={field}
              />
              <span className="mt-1 block text-[11px] text-muted-foreground" dir="ltr">
                {message.trim().length}/2000
              </span>
            </label>

            {error ? (
              <p className="rounded-xl bg-destructive/10 p-3 text-sm leading-relaxed text-destructive" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
            >
              <Send className="size-4 -scale-x-100" aria-hidden />
              {busy ? "جارٍ الإرسال…" : "إرسال الملاحظة"}
            </button>

            <Notice tone="backend">
              تُحفظ الملاحظة في جدول <code className="font-mono">feedback</code> في Supabase عند توفّر الخادم؛ وإلا تظهر رسالة واضحة بدل حفظ وهمي.
            </Notice>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

