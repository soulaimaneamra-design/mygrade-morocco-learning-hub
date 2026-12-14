/** Shared bits for the Admin Dashboard tabs — same purple/indigo tokens as the rest of the app. */

import type { ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export const field =
  "h-11 w-full rounded-xl border bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50";

export const fieldArea =
  "w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50";

export function FieldLabel({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1 block">
      <span className="block text-[11px] text-muted-foreground">{children}</span>
      {hint ? <span className="block text-[10px] text-muted-foreground/80">{hint}</span> : null}
    </span>
  );
}

export function AdminCard({
  title,
  description,
  children,
  className,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-4 shadow-soft", className)}>
      {title ? <h3 className="text-base font-semibold">{title}</h3> : null}
      {description ? (
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
      {children}
    </section>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <p
      className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm leading-relaxed text-destructive"
      role="alert"
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </p>
  );
}

export function LoadingRows({ label = "جارٍ التحميل…" }: { label?: string }) {
  return (
    <div className="space-y-2" role="status" aria-label={label}>
      <p className="text-sm text-muted-foreground">{label}</p>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-2xl border bg-muted/60" />
      ))}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-primary/30 bg-primary-soft p-4 text-sm leading-relaxed text-secondary-foreground">
      {children}
    </p>
  );
}

/** Format an ISO date/datetime for display (Arabic locale, dir-safe wrapper is the caller's job). */
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("ar-MA", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function fmtDay(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("ar-MA", { day: "numeric", month: "long", year: "numeric" });
}

/** 1-click copy helper (clipboard API with textarea fallback). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}
