import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Golden VIP badge shown next to MyGrade Pro members. */
export function ProBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-amber-950 shadow-soft",
        className,
      )}
      aria-label="مشترك Pro"
    >
      <Crown className="size-3" aria-hidden />
      <span dir="ltr">PRO</span>
    </span>
  );
}
