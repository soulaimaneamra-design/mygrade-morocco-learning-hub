/**
 * PWA registration for MyGrade.
 *
 * Production only: the service worker (`public/sw.js`) is network-first for
 * navigations and documents and never caches stale dev builds, so registering
 * it in development would only fight the Vite HMR client. The install prompt
 * is captured here so the UI can offer a calm, dismissible "install" button —
 * never a pop-up ad.
 */

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const listeners = new Set<() => void>();
let deferredPrompt: BeforeInstallPromptEvent | null = null;

function notify(): void {
  listeners.forEach((listener) => listener());
}

export function getInstallPrompt(): BeforeInstallPromptEvent | null {
  return deferredPrompt;
}

export function onInstallPromptChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function promptInstall(): Promise<boolean> {
  if (!deferredPrompt) return false;
  await deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  notify();
  return choice.outcome === "accepted";
}

/** Register sw.js (production) and capture the install prompt. Safe to call twice. */
export function registerPwa(): void {
  if (typeof window === "undefined") return;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });

  const isProd = import.meta.env.PROD;
  const isDevHost =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  if (!isProd || isDevHost || !("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // SW registration failed (old browser / blocked): the app still works online.
    });
  });
}
