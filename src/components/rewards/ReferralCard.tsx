import { useState } from "react";
import { Check, Copy, UserPlus, Users } from "lucide-react";
import { Notice } from "@/components/shared/Notice";
import { REFERRAL_FRIENDS_FOR_REWARD, REFERRAL_REWARD_DAYS } from "@/lib/gamification";
import { cn } from "@/lib/utils";

interface ReferralCardProps {
  /** Unique referral link (?ref=CODE). */
  link: string;
  /** Registered friends counted so far. */
  friends: number;
  /** Count one more registered friend; resolves true when the reward fired. */
  onCountFriend: () => boolean | Promise<boolean>;
}

/** Shareable referral link + progress towards the 7 free Pro days reward. */
export function ReferralCard({ link, friends, onCountFriend }: ReferralCardProps) {
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const inGroup = friends % REFERRAL_FRIENDS_FOR_REWARD;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // clipboard unavailable: select the text so the student can copy manually
      const input = document.getElementById("referral-link-input") as HTMLInputElement | null;
      input?.select();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const registerFriend = () => {
    const rewarded = onCountFriend();
    setMessage(
      rewarded
        ? `مبروك! أكملت ${REFERRAL_FRIENDS_FOR_REWARD} أصدقاء وحصلت على ${REFERRAL_REWARD_DAYS} أيام Pro مجانية.`
        : "تم تسجيل صديقك. واصل الدعوة للوصول إلى المكافأة!",
    );
  };

  return (
    <section
      className="rounded-2xl border bg-card p-4 shadow-soft"
      aria-labelledby="referral-title"
    >
      <div className="mb-1 flex items-center gap-2">
        <Users className="size-5 text-primary" aria-hidden />
        <h3 id="referral-title" className="text-base font-semibold">
          ادعُ أصدقاءك واربح Pro
        </h3>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        شارك رابطك الخاص: كل {REFERRAL_FRIENDS_FOR_REWARD} أصدقاء مسجلين يمنحونك{" "}
        {REFERRAL_REWARD_DAYS} أيام مجانية من MyGrade Pro.
      </p>

      <label className="mt-3 block">
        <span className="mb-1 block text-[11px] text-muted-foreground">رابط الدعوة الخاص بك</span>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input
            id="referral-link-input"
            type="text"
            dir="ltr"
            readOnly
            value={link}
            className="h-11 min-w-0 rounded-xl border bg-background px-3 font-mono text-xs outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
          />
          <button
            type="button"
            onClick={copyLink}
            className="flex h-11 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            {copied ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <Copy className="size-4" aria-hidden />
            )}
            {copied ? "تم النسخ" : "نسخ"}
          </button>
        </div>
      </label>

      <div className="mt-4" role="status" aria-live="polite">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            أصدقاء مسجلون: <span dir="ltr">{friends}</span>
          </span>
          <span>
            الهدف التالي:{" "}
            <span dir="ltr">
              {inGroup}/{REFERRAL_FRIENDS_FOR_REWARD}
            </span>
          </span>
        </div>
        <div className="mt-1.5 flex gap-1.5" aria-hidden>
          {Array.from({ length: REFERRAL_FRIENDS_FOR_REWARD }, (_, i) => (
            <span
              key={i}
              className={cn("h-2.5 flex-1 rounded-full", i < inGroup ? "bg-primary" : "bg-muted")}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={registerFriend}
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl border bg-primary-soft font-semibold text-secondary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <UserPlus className="size-4" aria-hidden />
        تسجيل صديق جديد (تجريبي)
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
        يُحتسب الأصدقاء المسجلون فعلياً عند توفر الخادم (حسابات Supabase). الزر أعلاه تجريبي على هذا
        الجهاز فقط ولا يُرسل شيئاً لأي خادم.
      </Notice>
    </section>
  );
}
