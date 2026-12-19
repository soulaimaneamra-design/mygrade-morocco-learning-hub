import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { BottomNav } from "../components/layout/BottomNav";
import { InstallPrompt } from "../components/layout/InstallPrompt";
import { AppStoreProvider } from "../store/app-store";
import { LanguageProvider } from "../store/language-store";
import { registerPwa } from "../lib/pwa";
import { CalculatorModal } from "../components/tools/CalculatorModal";
import { BrandSplash } from "../components/shared/BrandSplash";
import { ProfileSetup } from "../components/profile/ProfileSetup";
import { supabase } from "../integrations/supabase/client";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">الصفحة غير موجودة</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          الصفحة التي تبحث عنها غير موجودة أو تم نقلها.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            العودة إلى الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">تعذّر تحميل الصفحة</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          حدث خطأ من جهتنا. حاول مرة أخرى أو عد إلى الصفحة الرئيسية.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            إعادة المحاولة
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            الرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "MyGrade — رفيقك الدراسي" },
      {
        name: "description",
        content: "MyGrade تطبيق تعليمي للتلاميذ المغاربة من الابتدائي إلى الثانية باكالوريا.",
      },
      { name: "author", content: "MyGrade" },
      { property: "og:title", content: "MyGrade — رفيقك الدراسي" },
      {
        property: "og:description",
        content: "MyGrade تطبيق تعليمي للتلاميذ المغاربة من الابتدائي إلى الثانية باكالوريا.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "icon", href: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "manifest", href: "/manifest.json" },
      { name: "theme-color", content: "#5b21b6" },
      { name: "mobile-web-app-capable", content: "yes" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Readex+Pro:wght@500;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const [showSplash, setShowSplash] = useState(true);
  const [onboardingUserId, setOnboardingUserId] = useState<string | null>(null);

  // PWA: register the network-first service worker (production only, see lib/pwa.ts).
  useEffect(() => {
    registerPwa();
    const splashTimer = window.setTimeout(() => setShowSplash(false), 1800);
    return () => window.clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const applySession = async (sessionUserId: string | null) => {
      if (cancelled) return;
      if (!sessionUserId) {
        try {
          const guest = window.localStorage.getItem("mygrade-guest") === "1";
          if (!guest && window.location.pathname !== "/login") {
            window.location.assign("/login");
          }
        } catch {
          if (window.location.pathname !== "/login") window.location.assign("/login");
        }
        setOnboardingUserId(null);
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", sessionUserId)
        .maybeSingle();
      if (cancelled) return;
      const profile = data as Record<string, unknown> | null;
      const needsSetup =
        !profile?.level_id || !profile?.age || !profile?.study_language ||
        (["b1", "b2"].includes(String(profile.level_id)) && !profile?.branch);
      setOnboardingUserId(needsSetup ? sessionUserId : null);
      try {
        window.localStorage.removeItem("mygrade-guest");
      } catch {
        // Guest mode is a best-effort preference.
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      void applySession(data.session?.user.id ?? null);
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      void applySession(session?.user.id ?? null);
    });
    return () => {
      cancelled = true;
      authListener.subscription.unsubscribe();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <AppStoreProvider>
        <LanguageProvider>
          {showSplash ? <BrandSplash /> : null}
          {onboardingUserId ? (
            <ProfileSetup userId={onboardingUserId} onComplete={() => setOnboardingUserId(null)} />
          ) : null}
          <Outlet />
          <CalculatorModal />
          <InstallPrompt />
          <BottomNav />
        </LanguageProvider>
      </AppStoreProvider>
    </QueryClientProvider>
  );
}
