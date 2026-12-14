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
