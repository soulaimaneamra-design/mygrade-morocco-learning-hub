import type { ReactNode } from "react";

export function SectionHeading({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <h2 className="truncate text-lg font-semibold text-foreground">{title}</h2>
      {aside}
    </div>
  );
}
