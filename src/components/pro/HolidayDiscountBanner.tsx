import { useEffect, useState } from "react";
import { PartyPopper, Sparkles } from "lucide-react";
import { countdownTo, nextHoliday, type HolidayDiscount, type HolidayWindow } from "@/lib/pro-plans";

interface HolidayDiscountBannerProps {
  discount: HolidayDiscount | null;
  upcoming: HolidayWindow[];
}

/**
 * Festive countdown banner: while a Moroccan holiday is active it shows the
 * live discount countdown; otherwise it quietly announces the next holiday.
 * Renders nothing intrusive — it is a normal in-page banner, never a pop-up.
 */
export function HolidayDiscountBanner({ discount, upcoming }: HolidayDiscountBannerProps) {
  const [, forceTick] = useState(0);

  useEffect(() => {
    if (!discount) return;
    const id = window.setInterval(() => forceTick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [discount]);

  if (discount) {
    const remaining = countdownTo(discount.endsAt);
    const pad = (n: number) => String(n).padStart(2, "0");
    return (
      <section
        className="overflow-hidden rounded-2xl bg-hero p-4 text-hero-foreground shadow-lift"
        aria-labelledby="holiday-discount-title"
      >
        <div className="flex items-center gap-2">
          <PartyPopper className="size-5 shrink-0 text-amber-300" aria-hidden />
          <h2 id="holiday-discount-title" className="font-display text-base font-semibold">
            {discount.holiday.name} سعيد!
          </h2>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-hero-foreground/90">
          تخفيض خاص{" "}
          <strong dir="ltr" className="font-display text-amber-300">
            −{discount.percent}%
          </strong>{" "}
          على جميع باقات MyGrade Pro طيلة العطلة.
        </p>
        <div className="mt-3 flex items-center gap-2" aria-label="الوقت المتبقي على انتهاء التخفيض">
          {[
            { value: remaining.days, label: "يوم" },
            { value: remaining.hours, label: "ساعة" },
            { value: remaining.minutes, label: "دقيقة" },
            { value: remaining.seconds, label: "ثانية" },
          ].map((unit) => (
            <div
              key={unit.label}
              className="min-w-14 rounded-xl bg-hero-foreground/15 px-2 py-1.5 text-center ring-1 ring-hero-foreground/25"
            >
              <p className="font-display text-lg font-bold leading-none tabular-nums" dir="ltr">
                {pad(unit.value)}
              </p>
              <p className="mt-0.5 text-[10px] text-hero-foreground/80">{unit.label}</p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  const next = nextHoliday(upcoming);
  if (!next) return null;

  return (
    <section
      className="flex items-center gap-2.5 rounded-2xl border border-dashed border-primary/30 bg-primary-soft p-3 text-sm leading-relaxed text-secondary-foreground"
      aria-label={`المناسبة القادمة: ${next.name}`}
    >
      <Sparkles className="size-5 shrink-0 text-primary" aria-hidden />
      <p>
        قريباً: <strong>{next.name}</strong> — ترقّب تخفيضات العطل (حتى −30%) على باقات Pro.
      </p>
    </section>
  );
}
