import { useState } from "react";
import { Camera, CheckCircle2, Landmark, ShieldCheck, Smartphone, TriangleAlert, Wallet } from "lucide-react";
import { Notice } from "@/components/shared/Notice";
import {
  RECHARGE_CODE_DIGITS,
  RECHARGE_OPERATORS,
  formatMad,
  normalizeRechargeCode,
  validatePaymentProof,
  type PaymentProof,
  type PricedPlan,
  type ProSettings,
  type RechargeOperator,
} from "@/lib/pro-plans";
import { submitPaymentRequest } from "@/lib/pro";
import { cn } from "@/lib/utils";

interface PaymentCheckoutFormProps {
  plan: PricedPlan | null;
  settings: ProSettings;
  /** Called with the ISO expiry when the one-time 24h provisional Pro is granted. */
  onProvisionalGranted: (isoDate: string) => void;
}

const field =
  "h-11 w-full rounded-xl border bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

/**
 * Moroccan payment checkout: recharge code (Inwi / Orange / Maroc Telecom),
 * Cash Plus / bank RIB, or a receipt/SMS screenshot upload. Submissions are
 * validated, de-duplicated and logged as `pending_review` in Supabase;
 * the first valid submission unlocks a strictly one-time 24h provisional Pro.
 */
export function PaymentCheckoutForm({ plan, settings, onProvisionalGranted }: PaymentCheckoutFormProps) {
  const [operator, setOperator] = useState<RechargeOperator>("inwi");
  const [kind, setKind] = useState<"code" | "screenshot">("code");
  const [code, setCode] = useState("");
  const [receiptName, setReceiptName] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const digits = normalizeRechargeCode(code).length;
  const codeLooksValid = digits === RECHARGE_CODE_DIGITS;

  const submit = async () => {
    setError(null);
    setSuccess(null);
    if (!plan) {
      setError("اختر باقة أولاً.");
      return;
    }
    const proof: PaymentProof =
      kind === "code"
        ? { kind, operator, code: normalizeRechargeCode(code) }
        : { kind, operator, receiptName };
    const validation = validatePaymentProof(proof);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }
    setBusy(true);
    try {
      const result = await submitPaymentRequest({ planId: plan.id, proof, note });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (result.provisionalUntil) {
        onProvisionalGranted(result.provisionalUntil);
        setSuccess(
          "تم استلام دليلك! فُعّل لك Pro مجاناً لمدة 24 ساعة تجريبية (مرة واحدة فقط) ريثما يراجع المشرف طلبك ويؤكّد الدفع.",
        );
      } else {
        setSuccess("تم إرسال طلبك وهو قيد المراجعة. بعد تأكيد الدفع سيُفعّل Pro كاملاً على حسابك تلقائياً.");
      }
      setCode("");
      setReceiptName("");
      setNote("");
    } finally {
      setBusy(false);
    }
  };


  const operatorLabel = RECHARGE_OPERATORS.find((o) => o.id === operator)?.label;

  return (
    <section className="rounded-2xl border bg-card p-4 shadow-soft" aria-labelledby="payment-title">
      <div className="flex items-center gap-2">
        <Wallet className="size-5 text-primary" aria-hidden />
        <h2 id="payment-title" className="text-base font-semibold">
          الدفع عبر التعبئة / Cash Plus
        </h2>
      </div>

      {plan ? (
        <p className="mt-2 rounded-xl bg-primary-soft p-3 text-sm leading-relaxed text-secondary-foreground">
          الباقة المختارة: <strong>{plan.nameAr}</strong> —{" "}
          <span dir="ltr" className="font-semibold">
            {formatMad(plan.effectivePriceMad)}
          </span>{" "}
          لمدة {plan.days} يوماً.
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">اختر باقة أعلاه لتفعيل الدفع.</p>
      )}

      <div className="mt-3 space-y-1 text-xs leading-relaxed text-muted-foreground">
        {settings.paymentPhone ? (
          <p>
            ① اشحن الرقم{" "}
            <span dir="ltr" className="font-mono font-semibold text-foreground">
              {settings.paymentPhone}
            </span>{" "}
            بقيمة الباقة عبر {operatorLabel} ثم أرسل رمز التعبئة أدناه.
          </p>
        ) : (
          <p>
            ① اشحن رقم MyGrade الخاص بالتعبئة بقيمة الباقة ثم أرسل الرمز أدناه. (الرقم يُضبط من الإدارة في{" "}
            <code className="font-mono">app_settings</code>)
          </p>
        )}
        {settings.cashPlusRef ? (
          <p>
            ② أو ادفع عبر Cash Plus بالمرجع{" "}
            <span dir="ltr" className="font-mono font-semibold text-foreground">
              {settings.cashPlusRef}
            </span>{" "}
            وأرسل لقطة الوصل.
          </p>
        ) : null}
        {settings.bankRib ? (
          <p className="break-all">
            ② أو حوّل بنكياً إلى RIB:{" "}
            <span dir="ltr" className="font-mono font-semibold text-foreground">
              {settings.bankRib}
            </span>
          </p>
        ) : null}
        <p>③ الصق رمز التعبئة المكوّن من {RECHARGE_CODE_DIGITS} رقماً، أو أرفق لقطة شاشة لوصل الدفع / رسالة SMS.</p>
      </div>

      <label className="mt-3 block">
        <span className="mb-1 block text-[11px] text-muted-foreground">وسيلة الدفع</span>
        <select value={operator} onChange={(e) => setOperator(e.target.value as RechargeOperator)} className={field} aria-label="وسيلة الدفع">
          {RECHARGE_OPERATORS.map((op) => (
            <option key={op.id} value={op.id}>
              {op.label}
            </option>
          ))}
        </select>
      </label>

      <div role="tablist" aria-label="نوع الدليل" className="mt-3 grid grid-cols-2 gap-2">
        {[
          { id: "code" as const, label: "رمز التعبئة", icon: Smartphone },
          { id: "screenshot" as const, label: "لقطة وصل / SMS", icon: Camera },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={kind === id}
            onClick={() => setKind(id)}
            className={cn(
              "flex h-10 items-center justify-center gap-2 rounded-xl border text-sm font-medium outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40",
              kind === id ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        ))}
      </div>

      {kind === "code" ? (
        <label className="mt-3 block">
          <span className="mb-1 block text-[11px] text-muted-foreground">
            رمز التعبئة ({RECHARGE_CODE_DIGITS} رقماً{operator === "cash-plus" || operator === "bank-rib" ? " / مرجع الدفع" : ""})
          </span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="numeric"
            autoComplete="off"
            dir="ltr"
            placeholder="•••• •••• •••• ••"
            maxLength={25}
            className={cn(field, "text-center font-mono tracking-widest")}
            aria-invalid={digits > 0 && !codeLooksValid}
          />
          <span
            className={cn(
              "mt-1 block text-[11px]",
              digits === 0 ? "text-muted-foreground" : codeLooksValid ? "text-success" : "text-destructive",
            )}
            role="status"
          >
            {digits === 0
              ? `يجب أن يكون الرمز ${RECHARGE_CODE_DIGITS} رقماً بالضبط.`
              : `${digits}/${RECHARGE_CODE_DIGITS} رقم ${codeLooksValid ? "— صيغة صحيحة ✓" : "— أكمل الرمز"}`}
          </span>
        </label>
      ) : (
        <label className="mt-3 block">
          <span className="mb-1 block text-[11px] text-muted-foreground">لقطة شاشة لوصل الدفع أو رسالة SMS</span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setReceiptName(e.target.files?.[0]?.name ?? "")}
            className="block w-full text-xs text-muted-foreground file:me-2 file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-semibold file:text-primary-foreground"
          />
          {receiptName ? (
            <span className="mt-1 block truncate text-[11px] text-success" dir="ltr">
              {receiptName}
            </span>
          ) : null}
        </label>
      )}

      <label className="mt-3 block">
        <span className="mb-1 block text-[11px] text-muted-foreground">ملاحظة (اختياري)</span>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: رقم الهاتف الذي شُحن" maxLength={60} className={field} />
      </label>

      <button
        type="button"
        onClick={submit}
        disabled={busy || !plan}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
      >
        <ShieldCheck className="size-5" aria-hidden />
        {busy ? "جارٍ إرسال الطلب…" : "أرسل الدفع للتفعيل"}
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

      <ul className="mt-3 space-y-1 text-[11px] leading-relaxed text-muted-foreground">
        <li>• الرمز/الوصل يُستعمل مرة واحدة فقط — تُرفض أي محاولة تكرار تلقائياً.</li>
        <li>• أول طلب صحيح يمنح 24 ساعة Pro تجريبية واحدة فقط، ثم يُفعّل الاشتراك الكامل بعد مراجعة المشرف.</li>
        <li className="flex items-center gap-1">
          <Landmark className="size-3.5 shrink-0" aria-hidden />
          Cash Plus والتحويل البنكي (RIB) مدعومان عند ضبط بياناتهما من الإدارة.
        </li>
      </ul>

      <Notice tone="backend" className="mt-3">
        إرسال الطلبات وتفعيلها يعتمدان على جداول Supabase (<code className="font-mono">pro_requests</code>). إن لم تكن مهيأة بعد، ستظهر رسالة واضحة بدل حفظ وهمي.
      </Notice>
    </section>
  );
}
