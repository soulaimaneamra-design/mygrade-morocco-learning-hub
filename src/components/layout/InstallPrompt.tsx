import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";
import { getInstallPrompt, onInstallPromptChange, promptInstall } from "@/lib/pwa";

const DISMISSED_KEY = "mygrade-pwa-install-dismissed";

/**
 * Calm, dismissible install hint for the PWA — shown only when the browser
 * offers an install prompt and the student has not dismissed it.
 * Never a pop-up ad: it sits above the bottom nav and disappears on tap-away.
 */
export function InstallPrompt() {
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(DISMISSED_KEY) === "1");
    } catch {
      setDismissed(false);
    }
    const sync = () => setAvailable(getInstallPrompt() !== null);
    sync();
    return onInstallPromptChange(sync);
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // storage unavailable: hint stays hidden for this session only
    }
  };

  if (!available || dismissed) return null;

  return (
    <div
      className="fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-md items-center gap-3 rounded-2xl border bg-card p-3 shadow-lift"
      role="note"
      aria-label="تثبيت MyGrade على الهاتف"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
        <Download className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">ثبّت MyGrade على هاتفك</p>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          يعمل حتى بدون اتصال، ويفتح كتطبيق مستقل.
        </p>
      </div>
      <button
        type="button"
        onClick={() => void promptInstall()}
        className="h-10 shrink-0 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        تثبيت
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="إغلاق اقتراح التثبيت"
        className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
