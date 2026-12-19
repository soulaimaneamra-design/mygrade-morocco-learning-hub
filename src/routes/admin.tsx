/**
 * Admin Dashboard — لوحة تحكم الأدمن (single-owner mode).
 *
 * The owner (and only the owner) manages the whole app from here, across
 * five Supabase-connected tabs:
 *  1. الاشتراكات — Pro payment verification + activation codes
 *  2. الأسعار والإعدادات — pro_prices / payment_info / ads_config / holiday discount
 *  3. التقويم — Moroccan holidays & exams (calendar_events) + ministry seed
 *  4. المحتوى — lessons / exams / daily questions CRUD
 *  5. آراء التلاميذ — student feedback inbox
 *
 * Access rule (see src/lib/admin.ts):
 *  - signed-in user AND (profiles.is_admin = true OR email === soulaimaneamra@gmail.com)
 *  - Everyone else only sees an "admins only" notice — no admin queries run.
 *
 * Purple/indigo theme with Dark Mode (themed via CSS variables in styles.css;
 * the app's global theme toggle provides dark mode everywhere, admin included).
 */

import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ADMIN_EMAIL, isAuthorizedAdmin } from "@/lib/admin";
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Crown,
  Loader2,
  LogIn,
  MessageSquareHeart,
  ShieldCheck,
  Tags,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/lib/admin";
import type { AdminSettings } from "@/lib/admin-dashboard";
import { buildProPlansCatalog } from "@/lib/pro-plans";
import { fetchAdminSettings } from "@/lib/mygrade-admin";
import { useLanguage } from "@/store/language-store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SubscriptionsTab } from "@/components/admin/SubscriptionsTab";
import { PricingTab } from "@/components/admin/PricingTab";
import { CalendarTab } from "@/components/admin/CalendarTab";
import { ContentTab } from "@/components/admin/ContentTab";
import { FeedbackTab } from "@/components/admin/FeedbackTab";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  component: AdminDashboardPage,
});

const TABS = [
  { value: "subscriptions", label: "الاشتراكات", icon: Crown },
  { value: "pricing", label: "الأسعار", icon: Tags },
  { value: "calendar", label: "التقويم", icon: CalendarDays },
  { value: "content", label: "المحتوى", icon: BookOpen },
  { value: "feedback", label: "الآراء", icon: MessageSquareHeart },
] as const;

type AdminTabValue = (typeof TABS)[number]["value"];

/* ------------------------------------------------------------------ */
/* main page                                                           */
/* ------------------------------------------------------------------ */

function AdminDashboardPage() {
  const { t } = useLanguage();
  const { user, email, profile, loading } = useCurrentUser();
  const [activeTab, setActiveTab] = useState<AdminTabValue>("subscriptions");
  const [settingsOverride, setSettingsOverride] = useState<AdminSettings | null>(null);

  const isAdmin = isAuthorizedAdmin({ email }, profile);

  /*
   * Live app_settings — drives plan prices/durations everywhere (approvals
   * grant the CURRENT durations, not stale defaults). Only queried for the
   * admin; everyone else never triggers fetchAdminSettings.
   */
  const settingsQuery = useQuery({
    queryKey: ["admin", "settings"],
    queryFn: fetchAdminSettings,
    enabled: isAdmin,
  });
  const settings = settingsOverride ?? settingsQuery.data?.settings ?? null;

  /* The catalog shown on /pro — built from live settings when available. */
  const plans = buildProPlansCatalog(settings, new Date());

  const logout = async () => {
    await supabase.auth.signOut();
    toast.success("سُجِّل الخروج.");
  };

  if (loading) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl items-center justify-center px-4">
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="size-5 animate-spin" aria-hidden /> جارٍ تحميل لوحة التحكم…
        </p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl items-center justify-center px-4 py-10">
        <div className="rounded-2xl border bg-card p-6 text-center shadow-xs">
          <ShieldCheck className="mx-auto size-10 text-primary" aria-hidden />
          <h1 className="mt-3 text-xl font-bold">لوحة تحكم الأدمن</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            يجب تسجيل الدخول بحساب المالك (
            <span dir="ltr" className="font-mono text-xs">soulaimaneamra@gmail.com</span>) لعرض هذه الصفحة.
          </p>
          <Link
            to="/login"
            className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-110"
          >
            <LogIn className="size-4" aria-hidden /> تسجيل الدخول
          </Link>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl items-center justify-center px-4 py-10">
        <div className="rounded-2xl border bg-card p-6 text-center shadow-xs">
          <AlertTriangle className="mx-auto size-10 text-warning" aria-hidden />
          <h1 className="mt-3 text-xl font-bold">للمشرفين فقط</h1>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            حسابك <span dir="ltr" className="font-mono text-xs">{email ?? "no session"}</span> ليس حساب المالك،
            فلا يمكنك الوصول إلى لوحة التحكم.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            الحساب المطلوب: <span dir="ltr" className="font-mono text-xs">{ADMIN_EMAIL}</span>
          </p>
          <Button type="button" variant="outline" onClick={logout} className="mt-5 rounded-full">
            {t("profile.logout")}
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16">
      {/* ------- hero ------- */}
      <header className="mt-4 overflow-hidden rounded-3xl bg-gradient-to-l from-primary to-secondary p-5 text-primary-foreground shadow-md sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/20">
            <Crown className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold sm:text-2xl">لوحة تحكم الأدمن</h1>
            <p className="mt-1 text-sm leading-relaxed text-primary-foreground/85">
              تحقق من مدفوعات Pro، وأنشئ رموز التفعيل، وعدّل الأسعار، وأضف دروساً وعطلاً —
              كل شيء يُحفَظ مباشرة في Supabase.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <Badge className="border-transparent bg-white/20 text-primary-foreground">
            <ShieldCheck className="size-3.5" aria-hidden /> مالك التطبيق
          </Badge>
          <span dir="ltr" className="font-mono text-[11px] opacity-90">{email}</span>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="ms-auto h-8 rounded-full bg-white/20 text-primary-foreground shadow-none hover:bg-white/30"
            onClick={logout}
          >
            {t("profile.logout")}
          </Button>
        </div>
      </header>

      {/* ------- tabs ------- */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as AdminTabValue)}
        dir="rtl"
        className="mt-4"
      >
        <TabsList className="grid h-12 w-full grid-cols-5 rounded-2xl bg-primary-soft p-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className={cn(
                  "flex h-10 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold",
                  "data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {tab.label}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value="subscriptions" className="mt-4 space-y-4">
          <SubscriptionsTab plans={plans} />
        </TabsContent>

        <TabsContent value="pricing" className="mt-4">
          <PricingTab plans={plans} onSettingsSaved={setSettingsOverride} />
        </TabsContent>

        <TabsContent value="calendar" className="mt-4">
          <CalendarTab />
        </TabsContent>

        <TabsContent value="content" className="mt-4">
          <ContentTab />
        </TabsContent>

        <TabsContent value="feedback" className="mt-4">
          <FeedbackTab />
        </TabsContent>
      </Tabs>
    </main>
  );
}