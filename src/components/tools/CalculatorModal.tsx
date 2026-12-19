import { useEffect, useState } from "react";
import { Calculator, X } from "lucide-react";
import { ScientificCalculator } from "./ScientificCalculator";

export function CalculatorModal() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="فتح الحاسبة العلمية" className="fixed bottom-20 end-4 z-40 grid size-13 place-items-center rounded-full bg-primary text-primary-foreground shadow-lift outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40">
        <Calculator className="size-6" />
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 grid items-end bg-foreground/50 p-3 backdrop-blur-sm sm:place-items-center" role="dialog" aria-modal="true" aria-label="آلة حاسبة علمية" onClick={() => setOpen(false)}>
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-background p-4 shadow-lift" onClick={(event) => event.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">آلة حاسبة علمية</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="إغلاق" className="grid size-9 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
            </div>
            <ScientificCalculator compact />
          </div>
        </div>
      ) : null}
    </>
  );
}
