import { useState } from "react";
import { CheckCircle2, KeyRound, TriangleAlert } from "lucide-react";
import { isActivationCodeFormat } from "@/lib/pro-plans";
import { redeemActivationCode } from "@/lib/pro";
import { cn } from "@/lib/utils";

interface ActivationCodeFormProps {
  /** Called with the granted days when a one-time code is redeemed successfully. */
  onActivated: (days: number) => void;
}

const field =
  "h-11 w-full rounded-xl border bg-background px-3 text-center font-mono text-sm tracking-widest outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

/** Instant one-time activation code → immediate full Pro unlock. */
export function ActivationCodeForm({ onActivated }: ActivationCodeFormProps) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const formatOk = code.trim() ? isActivationCodeFormat(code) : true;

  const submit = async () => {
    setError(null);
    setSuccess(null);
    if (!isActivationCodeFormat(code)) {
      setError("صيغة رمز التفعيل غير صحيحة. تأكد من الرمز ثم حاول مجدداً.");
      return;
    }
    setBusy(true);
    try {
      const result = await redeemActivationCode(code);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onActivated(result.days);
      setSuccess(`تم التفعيل بنجاح! حصلت على ${result.days} يوماً من MyGrade Pro كاملة فوراً.`);
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border bg-card p-4 shadow-soft" aria-labelledby="activation-title">
      <div className="flex items-center gap-2">
        <KeyRound className="size-5 text-primary" aria-hidden />
        <h2 id="activation-title" className="text-base font-semibold">
          لديك رمز تفعيل؟
        </h2>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        رمز التفعيل أحادي الاستعمال يفتح Pro كاملاً فوراً دون انتظار المراجعة.
      </p>

      <label className="mt-3 block">
        <span className="mb-1 block text-[11px] text-muted-foreground">رمز التفعيل</span>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          dir="ltr"
          autoComplete="off"
          placeholder="MG-XXXX-XXXX"
          maxLength={40}
          className={cn(field, !formatOk && "border-destructive")}
          aria-invalid={!formatOk}
          onKeyDown={(e) => {
            if (e.key === "Enter") void submit();
          }}
        />
      </label>

      <button
        type="button"
        onClick={submit}
        disabled={busy || !code.trim()}
        className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 font-semibold text-amber-950 outline-hidden focus-visible:ring-3 focus-visible:ring-amber-500/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
      >
        <KeyRound className="size-4" aria-hidden />
        {busy ? "جارٍ التحقق…" : "فعّل Pro الآن"}
      </button>

      {error ? (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm leading-relaxed text-destructive" role="alert">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm leading-relaxed text-secondary-foreground" role="status">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          {success}
        </p>
      ) : null}
    </section>
  );
}
