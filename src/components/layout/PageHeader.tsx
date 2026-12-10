import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
}

/** Purple header for inner pages, with a back button to the homepage. */
export function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <header className="bg-hero rounded-b-[1.75rem] px-5 pt-5 pb-6 text-hero-foreground">
      <div className="mx-auto grid max-w-3xl grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <Link
          to="/"
          aria-label="رجوع إلى الرئيسية"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-hero-foreground/15 ring-1 ring-hero-foreground/25 outline-hidden focus-visible:ring-3 focus-visible:ring-hero-foreground/60"
        >
          <ChevronRight className="size-5" aria-hidden />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold">{title}</h1>
          {subtitle ? <p className="mt-0.5 truncate text-xs text-hero-foreground/85">{subtitle}</p> : null}
        </div>
      </div>
    </header>
  );
}
