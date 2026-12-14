import { Megaphone } from "lucide-react";
import type { ProSettings } from "@/lib/pro-plans";

/**
 * Clean, non-intrusive banner ad slot for the FREE tier only.
 * Hidden completely for Pro users (the parent/page decides with `isPro`);
 * never a pop-up, never overlaying content. Copy/link come from
 * `app_settings` and fall back to an honest in-house placeholder.
 */
export function AdSlot({ isPro, settings }: { isPro: boolean; settings: ProSettings }) {
  if (isPro) return null;

  const ad = settings.adSlot;
  const title = ad?.title ?? "مساحة إعلانية";
  const body =
    ad?.body ??
    "هذه المساحة تُعرض فقط في النسخة المجانية. رقّق إلى Pro لتختفي الإعلانات نهائياً.";

  const inner = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground" aria-hidden>
        <Megaphone className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold">{title}</span>
          <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            إعلان
          </span>
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{body}</span>
      </span>
    </>
  );

  const className =
    "flex items-center gap-3 rounded-2xl border border-dashed border-border bg-card/60 p-3 text-start outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

  return ad?.href ? (
    <a href={ad.href} target="_blank" rel="sponsored noopener noreferrer" className={className} aria-label={`إعلان: ${title}`}>
      {inner}
    </a>
  ) : (
    <div className={className} role="note" aria-label="مساحة إعلانية">
      {inner}
    </div>
  );
}
