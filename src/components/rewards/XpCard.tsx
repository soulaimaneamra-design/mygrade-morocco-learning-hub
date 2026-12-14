import { useState } from "react";
import { Crown, Sparkles, Zap } from "lucide-react";
import { Notice } from "@/components/shared/Notice";
import {
  PRO_XP_MULTIPLIER,
  REDEEM_COST_XP,
  REDEEM_DAYS,
  proDaysRemaining,
  type GamificationState,
} from "@/lib/gamification";
import { cn } from "@/lib/utils";
import { ProBadge } from "./ProBadge";

interface XpCardProps {
  gamification: GamificationState;
  isPro: boolean;
  /** Spend 1,000 XP for 3 Pro days; resolves true on success. */
  onRedeem: () => boolean;
}

/** XP balance, Pro status/days and the 1,000 XP → 3 Pro days redemption. */
export function XpCard({ gamification, isPro, onRedeem }: XpCardProps) {
  const [message, setMessage] = useState<string | null>(null);
  const daysLeft = proDaysRemaining(gamification);
  const progress = Math.min(100, Math.round((gamification.xp / REDEEM_COST_XP) * 100));

  const redeem = () => {
    setMessage(
      onRedeem()
        ? `تم الاستبدال! حصلت على ${REDEEM_DAYS} أيام مجانية من MyGrade Pro.`
        : `تحتاج إلى ${REDEEM_COST_XP.toLocaleString("en-US")} نقطة خبرة للاستبدال.`,
    );
  };

  return (
    <section className="rounded-2xl border bg-card p-4 shadow-soft" aria-labelledby="xp-title">
      <div className="flex flex-wrap items-center gap-2">
        <Sparkles className="size-5 text-primary" aria-hidden />
        <h3 id="xp-title" className="text-base font-semibold">
          نقاط الخبرة والمكافآت
        </h3>
        {isPro ? <ProBadge /> : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-primary-soft p-3">
          <p className="font-display text-2xl font-semibold text-primary" dir="ltr">
            {gamification.xp.toLocaleString("en-US")}
          </p>
          <p className="text-[11px] text-muted-foreground">نقطة خبرة قابلة للاستبدال</p>
        </div>
        <div className="rounded-xl bg-muted p-3">
          <p className="font-display text-2xl font-semibold text-foreground" dir="ltr">
            {gamification.lifetimeXp.toLocaleString("en-US")}
          </p>
          <p className="text-[11px] text-muted-foreground">مجموع النقاط المكتسبة</p>
        </div>
      </div>

      <p
        className={cn(
          "mt-3 flex items-center gap-1.5 text-sm font-medium",
          isPro ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground",
        )}
        role="status"
      >
        {isPro ? (
          <>
            <Crown className="size-4" aria-hidden />
            Pro مفعّل — متبقٍّ {daysLeft} {daysLeft === 1 ? "يوم" : "أيام"} (XP ×{PRO_XP_MULTIPLIER})
          </>
        ) : (
          <>
            <Zap className="size-4" aria-hidden />
            فعّل Pro للحصول على XP ×{PRO_XP_MULTIPLIER} مع شارة VIP الذهبية
          </>
        )}
      </p>

      <div className="mt-3">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>تقدمك نحو الاستبدال</span>
          <span dir="ltr">{progress}%</span>
        </div>
        <div
          className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={REDEEM_COST_XP}
          aria-valuenow={Math.min(gamification.xp, REDEEM_COST_XP)}
          aria-label="التقدم نحو 1000 نقطة خبرة"
        >
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={redeem}
        disabled={gamification.xp < REDEEM_COST_XP}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-400 font-semibold text-amber-950 outline-hidden focus-visible:ring-3 focus-visible:ring-amber-500/50 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
      >
        <Crown className="size-4" aria-hidden />
        استبدل {REDEEM_COST_XP.toLocaleString("en-US")} XP مقابل {REDEEM_DAYS} أيام Pro
      </button>

      {message ? (
        <p
          className="mt-3 rounded-xl bg-primary-soft p-3 text-sm leading-relaxed text-secondary-foreground"
          role="status"
        >
          {message}
        </p>
      ) : null}

      <Notice className="mt-3">
        تُحفظ النقاط والأيام على هذا الجهاز فقط حتى يُربط التطبيق بحساب وخادم.
      </Notice>
    </section>
  );
}
