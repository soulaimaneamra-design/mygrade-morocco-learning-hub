import { useEffect, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { GraduationCap, LogIn, Mail, UserRound } from "lucide-react";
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.navigate({ to: "/" });
    }
  }, [loading, user, router]);

  const signInWithGoogle = async () => {
    setError(null);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/`,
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

  const submitEmail = async () => {
    setError(null);
    setBusy(true);
    try {
      const result = mode === "signup"
        ? await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName } },
          })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (mode === "signup") {
        setError("تم إنشاء الحساب. تحقق من بريدك الإلكتروني إن كان التحقق مطلوباً.");
      } else {
        await router.navigate({ to: "/" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر إتمام تسجيل الدخول.");
    } finally {
      setBusy(false);
    }
  };

  const continueGuest = () => {
    window.localStorage.setItem("mygrade-guest", "1");
    void router.navigate({ to: "/" });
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
      <main className="mx-auto max-w-md px-5 pt-8">
        <div className="text-center">
          <span className="mx-auto grid size-20 place-items-center rounded-full bg-primary-soft text-primary">
            <GraduationCap className="size-11" strokeWidth={1.8} aria-hidden />
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold">MyGrade</h1>
          <p className="mt-1 text-sm text-muted-foreground">رفيقك الدراسي من الابتدائي إلى الباكالوريا</p>
        </div>

        {error && <div className="mt-5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>}

        <div className="mt-6 space-y-3">
          <Button type="button" onClick={() => void signInWithGoogle()} className="h-12 w-full rounded-xl bg-primary text-sm font-bold">
            <LogIn className="size-5" aria-hidden /> المتابعة باستخدام Google
          </Button>

          <div className="rounded-2xl border bg-card p-3">
            <div className="mb-3 grid grid-cols-2 rounded-xl bg-muted p-1">
              <button type="button" onClick={() => setMode("signin")} className={`h-9 rounded-lg text-sm ${mode === "signin" ? "bg-background font-semibold shadow-sm" : "text-muted-foreground"}`}>تسجيل الدخول</button>
              <button type="button" onClick={() => setMode("signup")} className={`h-9 rounded-lg text-sm ${mode === "signup" ? "bg-background font-semibold shadow-sm" : "text-muted-foreground"}`}>إنشاء حساب</button>
            </div>
            {mode === "signup" && (
              <input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="الاسم الكامل" className="mb-2 h-11 w-full rounded-xl border bg-background px-3 text-sm" />
            )}
            <input type="email" dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="البريد الإلكتروني" className="mb-2 h-11 w-full rounded-xl border bg-background px-3 text-sm" />
            <input type="password" dir="ltr" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="كلمة المرور" className="h-11 w-full rounded-xl border bg-background px-3 text-sm" />
            <Button type="button" variant="outline" disabled={busy} onClick={() => void submitEmail()} className="mt-3 h-11 w-full rounded-xl text-sm font-bold">
              <Mail className="size-4" aria-hidden /> {mode === "signup" ? "إنشاء الحساب" : "تسجيل الدخول"}
            </Button>
          </div>

          <button type="button" onClick={continueGuest} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border bg-card text-sm font-bold">
            <UserRound className="size-5" aria-hidden /> الدخول كزائر
          </button>
          <p className="px-3 text-center text-xs leading-relaxed text-muted-foreground">
            في وضع الزائر لن يتم حفظ نقاط XP والمستوى والتقدم الدراسي.
          </p>
        </div>
      </main>
    </div>
  );
}