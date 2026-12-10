import { GraduationCap } from "lucide-react";

/** Brand mark for use on the purple header. */
export function Logo() {
  return (
    <div className="flex items-center gap-2" dir="ltr">
      <span className="grid size-9 place-items-center rounded-xl bg-primary-foreground/15 ring-1 ring-primary-foreground/25">
        <GraduationCap className="size-5" aria-hidden />
      </span>
      <span className="font-display text-lg font-semibold tracking-tight">MyGrade</span>
    </div>
  );
}
