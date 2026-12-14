import { Check, Crown } from "lucide-react";
import { formatMad, type PricedPlan } from "@/lib/pro-plans";
import { cn } from "@/lib/utils";

export const PRO_PERKS = [
  "نقاط خبرة ×2 على كل نشاط",
  "شارة VIP الذهبية PRO",
  "بدون إعلانات نهائياً",
  "أيام إضافية من النقاط والدعوات",
] as const;

interface PlanCardProps {
  plan: PricedPlan;
  selected: boolean;
  onSelect: (plan: PricedPlan) => void;
}

/** One Pro pricing card; discounted prices show the original struck through. */
export function PlanCard({ plan, selected, onSelect }: PlanCardProps) {
  const perDay = (amount: number) => (amount / Math.max(1, plan.days)).toFixed(2);

  return (
    <button
      type="button"
      onClick={() => onSelect(plan)}
      aria-pressed={selected}
      className={cn(
        "relative w-full rounded-2xl border bg-card p-4 text-start shadow-soft outline-hidden transition focus-visible:ring-3 focus-visible:ring-ring/40",
        selected ? "border-primary ring-2 ring-primary/40" : "border-border hover:border-primary/50",
        plan.popular && "border-amber-400/70",
      )}
    >
      {plan.popular ? (
        <span className="absolute -top-2.5 start-4 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-amber-950 shadow-soft">
          <Crown className="size-3" aria-hidden />
              أفضل قيمة
        </span>
      ) : null}

      {plan.originalPriceMad !== null ? (
        <span className="absolute top-3 end-3 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold text-destructive-foreground" dir="ltr">
          −{plan.discountPercent}%
        </span>
      ) : null}

      <h3 className="pe-16 font-display text-base font-semibold">{plan.nameAr}</h3>
      <p className="mt-0.5 text-xs text-muted-foreground" dir="ltr">
        {plan.days} days access
      </p>

      <div className="mt-2 flex flex-wrap items-baseline gap-2">
        <span className="font-display text-2xl font-bold text-primary">{formatMad(plan.effectivePriceMad)}</span>
        {plan.originalPriceMad !== null ? (
          <span className="text-sm text-muted-foreground line-through" dir="ltr">
            {formatMad(plan.originalPriceMad)}
          </span>
        ) : null}
      </div>
      <p className="mt-0.5 text-[11px] text-muted-foreground" dir="ltr">
        ≈ {perDay(plan.effectivePriceMad)} MAD / day
      </p>

      <ul className="mt-3 space-y-1.5">
        {PRO_PERKS.map((perk) => (
          <li key={perk} className="flex items-center gap-1.5 text-xs text-secondary-foreground">
            <Check className="size-3.5 shrink-0 text-success" aria-hidden />
            {perk}
          </li>
        ))}
      </ul>

      <span
        className={cn(
          "mt-3 flex h-10 items-center justify-center rounded-xl text-sm font-semibold",
          selected
            ? "bg-primary text-primary-foreground"
            : "border bg-background text-foreground",
        )}
      >
        {selected ? "الباقة المختارة" : "اختر هذه الباقة"}
      </span>
    </button>
  );
}
