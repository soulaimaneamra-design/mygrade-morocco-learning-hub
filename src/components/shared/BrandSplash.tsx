import { GraduationCap } from "lucide-react";

export function BrandSplash() {
  return (
    <div
      className="brand-splash fixed inset-0 z-[100] grid place-items-center bg-hero"
      dir="ltr"
      role="status"
      aria-label="Loading MyGrade"
    >
      <div className="flex flex-col items-center">
        <div className="brand-splash-emblem grid size-28 place-items-center rounded-full border border-white/25 bg-white/15 shadow-2xl backdrop-blur-sm">
          <GraduationCap className="size-16 text-white" strokeWidth={1.8} aria-hidden />
        </div>
        <h1 className="brand-splash-title mt-5 font-display text-3xl font-bold text-white">
          MyGrade
        </h1>
      </div>
    </div>
  );
}
