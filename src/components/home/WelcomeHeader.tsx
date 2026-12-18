import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { Logo } from "@/components/shared/Logo";
import { ProBadge } from "@/components/rewards/ProBadge";
import { useAppStore } from "@/store/app-store";
import { useLanguage } from "@/store/language-store";

export function WelcomeHeader() {
  const { gamification, isPro } = useAppStore();
  const { t } = useLanguage();
  return (
    <header className="bg-hero rounded-b-[2rem] px-5 pt-6 pb-16 text-hero-foreground">
      <div className="mx-auto max-w-3xl">
        <Logo />
        <h1 className="mt-7 text-3xl leading-snug font-semibold">{t("home.welcome")}</h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-hero-foreground/85">
          {t("home.subtitle")}
        </p>
        <Link
          to="/rewards"
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-hero-foreground/15 px-3 py-1.5 text-sm font-medium ring-1 ring-hero-foreground/25 outline-hidden focus-visible:ring-3 focus-visible:ring-hero-foreground/60"
          aria-label={`رصيد نقاط الخبرة: ${gamification.xp} نقطة. عرض لوحة الشرف`}
        >
          <Sparkles className="size-4" aria-hidden />
          <span dir="ltr">{gamification.xp.toLocaleString("en-US")} XP</span>
          {isPro ? <ProBadge /> : null}
        </Link>
      </div>
    </header>
  );
}
