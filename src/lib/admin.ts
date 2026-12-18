import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Sole authorized admin (matches VITE_ADMIN_EMAIL + public.is_admin() in supabase_full_setup.sql). */
export const ADMIN_EMAIL = (
  ((import.meta.env?.VITE_ADMIN_EMAIL as string | undefined) ?? "soulaimaneamra@gmail.com")
    .trim()
    .toLowerCase() || "soulaimaneamra@gmail.com"
);

export function isAdminEmail(email: string | null | undefined): boolean {
  return !!email && email.trim().toLowerCase() === ADMIN_EMAIL;
}

/** /admin access requires BOTH the sole admin email AND profiles.is_admin === true. */
export function isAuthorizedAdmin(
  user: { email?: string | null } | null | undefined,
  profile: { is_admin?: boolean | null } | null | undefined,
): boolean {
  return isAdminEmail(user?.email) && profile?.is_admin === true;
}

export function useCurrentUser(): {
  user: { id: string | null } | null;
  email: string | null;
  profile: { is_admin?: boolean | null } | null;
  loading: boolean;
  error: Error | null;
} {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ id: string | null } | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ is_admin?: boolean | null } | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;

    const applySession = async (session: Session | null) => {
      if (cancelled) return;
      try {
        if (session?.user) {
          const userEmail = session.user.email?.trim().toLowerCase() ?? null;
          setUser({ id: session.user.id });
          setEmail(userEmail);
          
          const { data: prof, error: profError } = await supabase
            .from("profiles")
            .select("id, is_admin")
            .eq("id", session.user.id)
            .maybeSingle();

          if (cancelled) return;
          if (profError) {
            setError(profError);
            setProfile(null);
          } else {
            setError(null);
            setProfile(prof ?? null);
          }
        } else {
          setUser(null);
          setEmail(null);
          setProfile(null);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    (async () => {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (cancelled) return;
        if (sessionError) {
          setError(sessionError);
          setLoading(false);
          return;
        }
        await applySession(data.session ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err : new Error(String(err)));
          setLoading(false);
        }
      }
    })();

    const {
      data: authListener,
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      applySession(session);
    });

    return () => {
      cancelled = true;
      authListener.subscription.unsubscribe();
    };
  }, []);

  return { user, email, profile, loading, error };
}
