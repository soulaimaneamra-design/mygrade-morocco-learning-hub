/**
 * Tab 2 — الأسعار والإعدادات (Pricing & Settings / app_settings).
 * Edits Pro prices + durations, the holiday-discount toggle + percent,
 * payment destinations (Inwi/Orange/Maroc Telecom/Cash Plus/RIB) and the
 * free-tier ads config. Persists flat columns AND jsonb containers.
 */

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  AdminCard,
  ErrorBanner,
  FieldLabel,
  LoadingRows,
  field,
} from "@/components/admin/admin-shared";
import type { AdminSettings } from "@/lib/admin-dashboard";
import { clampDiscountPercent, type ProPlan } from "@/lib/pro-plans";
import { fetchAdminSettings, saveAdminSettings } from "@/lib/mygrade-admin";
import { cn } from "@/lib/utils";

interface PricingTabProps {
  plans: ProPlan[];
  onSettingsSaved: (settings: AdminSettings) => void;
}

export function PricingTab({ plans, onSettingsSaved }: PricingTabProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<AdminSettings | null>(null);

  const query = useQuery({ queryKey: ["admin", "settings"], queryFn: fetchAdminSettings });

  useEffect(() => {
    if (query.data && !form) setForm(query.data.settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data]);

  const saveMut = useMutation({
    mutationFn: (settings: AdminSettings) => saveAdminSettings(settings, plans),
    onSuccess: (_data, settings) => {
      onSettingsSaved(settings);
      void queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      void queryClient.invalidateQueries({ queryKey: ["pro", "catalog"] });
      toast.success("حُفظت الأسعار والإعدادات في app_settings.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر الحفظ."),
  });

  if (query.isPending || !form) {
    return query.error ? (
      <ErrorBanner message={query.error instanceof Error ? query.error.message : "تعذّر تحميل الإعدادات."} />
    ) : (
      <LoadingRows label="جارٍ تحميل الأسعار والإعدادات…" />
    );
  }

  const setPrice = (planId: string, patch: Partial<{ price: number; days: number }>) =>
    setForm((prev) =>
      prev ? { ...prev, proPrices: { ...prev.proPrices, [planId]: { ...prev.proPrices[planId], ...patch } } } : prev,
    );

  const setPayment = (key: keyof AdminSettings["paymentInfo"], value: string) =>
    setForm((prev) => (prev ? { ...prev, paymentInfo: { ...prev.paymentInfo, [key]: value } } : prev));

  const setAds = (key: keyof AdminSettings["adsConfig"], value: string) =>
    setForm((prev) => (prev ? { ...prev, adsConfig: { ...prev.adsConfig, [key]: value } } : prev));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    saveMut.mutate({
      ...form,
      holidayDiscountPercent: clampDiscountPercent(form.holidayDiscountPercent),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <AdminCard
        title="أسعار باقات Pro"
        description="السعر بالدرهم والمدة بالأيام — تنعكس فوراً على صفحة Pro للتلاميذ."
      >
        <div className="mt-3 space-y-3">
          {plans.map((plan) => {
            const entry = form.proPrices[plan.id] ?? { price: plan.priceMad, days: plan.days };
            return (
              <div key={plan.id} className="rounded-xl border bg-background p-3">
                <div className="flex items-center gap-2">
                  <p className="font-semibold">{plan.nameAr}</p>
                  <Badge variant="outline" dir="ltr" className="text-[11px]">
                    {plan.id}
                  </Badge>
                  {plan.popular ? (
                    <Badge className="border-transparent bg-primary text-[11px] text-primary-foreground">
                      الأفضل قيمة
                    </Badge>
                  ) : null}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <label className="block">
                    <FieldLabel>السعر (درهم)</FieldLabel>
                    <Input
                      type="number"
                      min={1}
                      step="0.5"
                      value={entry.price}
                      onChange={(e) => setPrice(plan.id, { price: Number(e.target.value) })}
                      dir="ltr"
                      className={cn(field, "text-center font-mono")}
                    />
                  </label>
                  <label className="block">
                    <FieldLabel>المدة (يوم)</FieldLabel>
                    <Input
                      type="number"
                      min={1}
                      step={1}
                      value={entry.days}
                      onChange={(e) => setPrice(plan.id, { days: Math.trunc(Number(e.target.value)) || 1 })}
                      dir="ltr"
                      className={cn(field, "text-center font-mono")}
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </AdminCard>

      <AdminCard
        title="تخفيض العطل"
        description="يُطبَّق تلقائياً خلال العطل المغربية المحددة في تبويب التقويم. النطاق المسموح 20%–30%."
      >
        <div className="mt-3 space-y-3">
          <div className="flex items-center gap-3 rounded-xl border bg-background p-3">
            <Switch
              id="holiday-toggle"
              checked={form.holidayDiscountEnabled}
              onCheckedChange={(checked) =>
                setForm((prev) => (prev ? { ...prev, holidayDiscountEnabled: checked } : prev))
              }
            />
            <label htmlFor="holiday-toggle" className="flex-1 cursor-pointer">
              <span className="block text-sm font-semibold">تفعيل خصم العطل التلقائي</span>
              <span className="block text-[11px] text-muted-foreground">
                {form.holidayDiscountEnabled
                  ? "مفعّل — تظهر التخفيضات للتلاميذ خلال العطل."
                  : "معطّل — تُعرض الأسعار الكاملة دائماً."}
              </span>
            </label>
            <Badge className={form.holidayDiscountEnabled ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"}>
              {form.holidayDiscountEnabled ? "مفعّل" : "معطّل"}
            </Badge>
          </div>
          <label className="block">
            <FieldLabel hint="يُقصّ تلقائياً بين 20 و30">نسبة الخصم الافتراضية (%)</FieldLabel>
            <Input
              type="number"
              min={20}
              max={30}
              value={form.holidayDiscountPercent}
              onChange={(e) => {
                const v = Number(e.target.value);
                setForm((prev) => (prev ? { ...prev, holidayDiscountPercent: v } : prev));
              }}
              onBlur={() =>
                setForm((prev) =>
                  prev ? { ...prev, holidayDiscountPercent: clampDiscountPercent(prev.holidayDiscountPercent) } : prev,
                )
              }
              dir="ltr"
              className={cn(field, "text-center font-mono")}
            />
          </label>
        </div>
      </AdminCard>

      <AdminCard
        title="بيانات الدفع للمشتري"
        description="الأرقام والحسابات التي يظهرها التطبيق للتلاميذ عند الدفع المحلي."
      >
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <FieldLabel>Inwi — رقم التعبئة</FieldLabel>
            <Input
              value={form.paymentInfo.inwi}
              onChange={(e) => setPayment("inwi", e.target.value)}
              dir="ltr"
              placeholder="06 XX XX XX XX"
              className={cn(field, "font-mono")}
            />
          </label>
          <label className="block">
            <FieldLabel>Orange — رقم التعبئة</FieldLabel>
            <Input
              value={form.paymentInfo.orange}
              onChange={(e) => setPayment("orange", e.target.value)}
              dir="ltr"
              placeholder="07 XX XX XX XX"
              className={cn(field, "font-mono")}
            />
          </label>
          <label className="block">
            <FieldLabel>Maroc Telecom — رقم التعبئة</FieldLabel>
            <Input
              value={form.paymentInfo.marocTelecom}
              onChange={(e) => setPayment("marocTelecom", e.target.value)}
              dir="ltr"
              placeholder="06 XX XX XX XX"
              className={cn(field, "font-mono")}
            />
          </label>
          <label className="block">
            <FieldLabel>Cash Plus — رقم / مرجع</FieldLabel>
            <Input
              value={form.paymentInfo.cashPlus}
              onChange={(e) => setPayment("cashPlus", e.target.value)}
              dir="ltr"
              placeholder="…"
              className={cn(field, "font-mono")}
            />
          </label>
          <label className="block sm:col-span-2">
            <FieldLabel>RIB — الحساب البنكي</FieldLabel>
            <Input
              value={form.paymentInfo.rib}
              onChange={(e) => setPayment("rib", e.target.value)}
              dir="ltr"
              placeholder="XXX MMM CCCCCCCCCCCCCC"
              className={cn(field, "font-mono")}
            />
          </label>
        </div>
      </AdminCard>

      <AdminCard
        title="إعلانات الحساب المجاني"
        description="روابط/نصوص الإعلانات التي تظهر لمستخدمي الخطة المجانية (AdSlot)."
      >
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="block">
            <FieldLabel>رابط الإعلان</FieldLabel>
            <Input
              value={form.adsConfig.adUrl}
              onChange={(e) => setAds("adUrl", e.target.value)}
              dir="ltr"
              placeholder="https://…"
              className={cn(field, "font-mono")}
            />
          </label>
          <label className="block">
            <FieldLabel>نص الإعلان</FieldLabel>
            <Input
              value={form.adsConfig.adText}
              onChange={(e) => setAds("adText", e.target.value)}
              placeholder="دروس دعم — احجز مكانك"
              className={cn(field)}
            />
          </label>
          <label className="block">
            <FieldLabel hint="نصي — يُحفظ كما هو">أيام ظهور الإعلان</FieldLabel>
            <Input
              value={form.adsConfig.adDays}
              onChange={(e) => setAds("adDays", e.target.value)}
              dir="ltr"
              placeholder="7"
              className={cn(field, "font-mono")}
            />
          </label>
        </div>
      </AdminCard>

      <AdminCard title="حدود الخطة المجانية" description="حصص AI والأسئلة اليومية المسموحة للمجانيين.">
        <div className="mt-1 flex items-start gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            تُحفظ هذه الحدود في <span dir="ltr" className="font-mono">app_settings</span> (
            <span dir="ltr" className="font-mono">daily_free_ai_quota</span> /{" "}
            <span dir="ltr" className="font-mono">daily_free_question_limit</span>) ضمن نفس الحفظ.
            القيم الحالية: AI مجاني يومياً{" "}
            <strong className="text-foreground">{form.dailyFreeAiQuota}</strong> · أسئلة مجانية يومياً{" "}
            <strong className="text-foreground">{form.dailyFreeQuestionLimit}</strong>.
          </p>
        </div>
      </AdminCard>

      <Button
        type="submit"
        disabled={saveMut.isPending}
        className="h-12 w-full rounded-2xl text-base font-bold"
      >
        <Save className="size-5" aria-hidden />
        {saveMut.isPending ? "جارٍ الحفظ…" : "حفظ الأسعار والإعدادات"}
      </Button>
    </form>
  );
}