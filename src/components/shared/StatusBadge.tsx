import { Check, Clock, Server } from "lucide-react";
import type { FeatureStatus } from "@/data/features";
import { cn } from "@/lib/utils";

const config = {
  ready: { label: "متاح", icon: Check, className: "bg-success/15 text-success" },
  soon: { label: "قريباً", icon: Clock, className: "bg-secondary text-secondary-foreground" },
  backend: {
    label: "يتطلب خادماً",
    icon: Server,
    className: "bg-warning text-warning-foreground",
  },
} as const;

export function StatusBadge({ status, className }: { status: FeatureStatus; className?: string }) {
  const { label, icon: Icon, className: tone } = config[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        tone,
        className,
      )}
    >
      <Icon className="size-3" aria-hidden />
      {label}
    </span>
  );
}
