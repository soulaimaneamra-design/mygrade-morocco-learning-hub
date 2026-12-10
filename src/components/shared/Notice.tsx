import type { ReactNode } from "react";
import { Info, Server } from "lucide-react";
import { cn } from "@/lib/utils";

interface NoticeProps {
  /** "backend" = needs a server to work; "info" = general note. */
  tone?: "info" | "backend";
  children: ReactNode;
  className?: string;
}

export function Notice({ tone = "info", children, className }: NoticeProps) {
  const Icon = tone === "backend" ? Server : Info;
  return (
    <div
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 rounded-2xl p-3 text-xs leading-relaxed",
        tone === "backend"
          ? "bg-warning text-warning-foreground"
          : "border border-dashed border-primary/30 bg-primary-soft text-secondary-foreground",
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>{children}</p>
    </div>
  );
}
