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
} {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ id: string | null } | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ is_admin?: boolean | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const session = await supabase.auth.getSession();
        if (cancelled || !session) {
          setLoading(false);
          return;
        }
        setUser(session.user ? { id: session.user.id } : null);
        setEmail(session.user ? session.user.email ?? null : null);
        if (session.user) {
          const { data: prof } = await (supabase as any)
            .from("profiles")
            .select("id, is_admin")
            .eq("id", session.user.id)
            .maybeSingle();
          if (!cancelled) setProfile(prof ?? null);
        }
      } catch {
        // ignore — stay signed out
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { user, email, profile, loading };
}
