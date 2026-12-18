import { useEffect, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/lib/admin";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [{ title: "تسجيل الدخول — MyGrade" }],
  }),
  component: LoginPage,
});

function LoginPage() {
  const router = useRouter();
  const { user, loading } = useCurrentUser();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      router.navigate({ to: "/admin" });
    }
  }, [loading, user, router]);

  const signInWithGoogle = async () => {
    setError(null);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/admin`,
          skipBrowserRedirect: true,
        },
      });
      if (error) {
        setError(error.message || "تعذّر تسجيل الدخول عبر جوجل. يرجى المحاولة مرة أخرى.");
        return;
      }
      if (data?.url) {
        window.location.assign(data.url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر تسجيل الدخول عبر جوجل. يرجى المحاولة مرة أخرى.");
    }
  };

  if (loading) {
    return (
      <main
        className="mx-auto flex min-h-dvh w-full max-w-3xl items-center justify-center px-4"
      >
        <p
          className="flex items-center gap-2 text-sm text-muted-foreground"
          role="status"
        >
          <LogIn className="size-5 animate-spin" aria-hidden /> جارٍ التحقق من تسجيل الدخول…
        </p>
      </main>
    );
  }

  return (
    <div className="min-h-screen pb-28" dir="rtl">
      <header className="mb-4 text-center">
        <h1 className="text-2xl font-bold text-foreground">
          تسجيل الدخول
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          سجل دخولك إلى لوحة التحكم الخاصة بك
        </p>
      </header>

      {error && (
        <div
          className="rounded-lg border border-destructive/50 bg-destructive p-3 text-destructive text-sm"
        >
          {error}
        </div>
      )}

      <main className="mx-auto max-w-md px-5 pt-4">
        <Button
          onClick={signInWithGoogle}
          className="rounded-full bg-primary px-6 py-2 text-sm font-bold text-primary-foreground shadow-sm transition hover:brightness-110"
        >
          <LogIn className="size-4" aria-hidden />
          Sign in with Google
        </Button>
      </main>
    </div>
  );
}