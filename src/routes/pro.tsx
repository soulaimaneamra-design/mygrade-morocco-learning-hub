import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Crown, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Notice } from "@/components/shared/Notice";
import { ProBadge } from "@/components/rewards/ProBadge";
import { AdSlot } from "@/components/pro/AdSlot";
import { ActivationCodeForm } from "@/components/pro/ActivationCodeForm";
import { HolidayDiscountBanner } from "@/components/pro/HolidayDiscountBanner";
import { PaymentCheckoutForm } from "@/components/pro/PaymentCheckoutForm";
import { PlanCard } from "@/components/pro/PlanCard";
import { proDaysRemaining } from "@/lib/gamification";
import { activeHolidayDiscount, pricePlans, type PricedPlan } from "@/lib/pro-plans";
import { useProCatalog } from "@/lib/pro";
import { pageMeta } from "@/lib/seo";
import { useAppStore } from "@/store/app-store";

export const Route = createFileRoute("/pro")({
  head: () => ({
    meta: pageMeta(
      "MyGrade Pro — الباقات والأسعار",
      "باقات MyGrade Pro: أسبوع الامتحان، الشهرية، الدورة والامتحانات والسنة الدراسية، مع تخفيضات العطل المغربية والدفع بالتعبئة.",
    ),
  }),
  component: ProPage,
});

function ProPage() {
  const { gamification, isPro, grantProDays, grantProUntil } = useAppStore();
  const { data: catalog } = useProCatalog();
  const [selectedId, setSelectedId] = useState<string>("academic-year");

  const settings = catalog?.settings;
  const discount = useMemo(
    () => (settings && catalog ? activeHolidayDiscount(catalog.holidays, settings) : null),
    [catalog, settings],
  );
  const pricedPlans = useMemo(
    () => (settings ? pricePlans(settings.plans, discount) : []),
    [settings, discount],
  );
  const selectedPlan: PricedPlan | null =
    pricedPlans.find((p) => p.id === selectedId) ?? pricedPlans[pricedPlans.length - 1] ?? null;

  const daysLeft = proDaysRemaining(gamification);

  return (
    <div className="min-h-screen pb-28">
      <PageHeader title="MyGrade Pro" subtitle="باقات مرنة · تخفيضات العطل · تفعيل فوري" />
      <main className="mx-auto max-w-3xl space-y-4 px-5 pt-5">
        <section
          className="rounded-2xl border bg-card p-4 shadow-soft"
          aria-label="حالة اشتراكك"
          role="status"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Crown className="size-5 text-amber-500" aria-hidden />
            <h2 className="text-base font-semibold">حالة MyGrade Pro</h2>
            {isPro ? <ProBadge /> : null}
          </div>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {isPro ? (
              <>
                مفعّل — متبقٍّ {daysLeft} {daysLeft === 1 ? "يوم" : "أيام"} (نقاط ×2 · بدون إعلانات).
              </>
            ) : (
              "النسخة المجانية: نقاط عادية مع مساحة إعلانية هادئة. رقّق أدناه لتفعيل كل مزايا Pro."
            )}
          </p>
          {isPro ? (
            <p className="mt-2 text-xs text-muted-foreground">
              يمكنك تمديد اشتراكك في أي وقت باختيار باقة جديدة — تُضاف الأيام فوق المتبقي.
            </p>
          ) : null}
        </section>

        {settings && catalog ? (
          <HolidayDiscountBanner discount={discount} upcoming={catalog.holidays} />
        ) : (
          <p className="rounded-2xl border border-dashed border-primary/30 bg-primary-soft p-3 text-sm text-secondary-foreground" role="status">
            جارٍ تحميل الباقات والعروض…
          </p>
        )}

        <section aria-labelledby="plans-title">
          <div className="mb-3 flex items-center gap-2">
            <Sparkles className="size-5 text-primary" aria-hidden />
            <h2 id="plans-title" className="text-lg font-semibold">
              باقات Pro
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {pricedPlans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                selected={selectedPlan?.id === plan.id}
                onSelect={(p) => setSelectedId(p.id)}
              />
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            الأسعار قابلة للتعديل من <code className="font-mono" dir="ltr">app_settings</code> في Supabase
            (والقيم الافتراضية 10 / 20 / 50 / 100 درهم). خلال العطل المغربية تُطبَّق تخفيضات تلقائية من 20% إلى 30%.
          </p>
        </section>

        <PaymentCheckoutForm
          plan={selectedPlan}
          settings={settings ?? { plans: [], paymentPhone: "", cashPlusRef: "", bankRib: "", holidayDiscountPercent: 20, adSlot: null }}
          onProvisionalGranted={grantProUntil}
        />

        <ActivationCodeForm onActivated={grantProDays} />

        <AdSlot isPro={isPro} settings={settings ?? { plans: [], paymentPhone: "", cashPlusRef: "", bankRib: "", holidayDiscountPercent: 20, adSlot: null }} />

        <Notice tone="backend">
          الدفع والتفعيل بالرموز يعتمدان على جداول Supabase (<code className="font-mono">pro_requests</code> و
          <code className="font-mono">activation_codes</code>) وإعدادات <code className="font-mono">app_settings</code>. حتى
          تُهيَّأ هذه الجداول في Lovable، لن يُحفظ أي طلب فعلياً وستظهر رسالة واضحة.{" "}
          <Link to="/rewards" className="font-semibold underline underline-offset-2">
            جرّب كسب أيام Pro مجاناً من النقاط
          </Link>
        </Notice>
      </main>
    </div>
  );
}
