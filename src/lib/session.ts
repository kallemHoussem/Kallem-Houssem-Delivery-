import { createClient } from "@/lib/supabase/server";
import { redirect } from "@/i18n/navigation";
import type { AppRole } from "@/lib/roles";

export async function getSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser(); // validates the JWT with Supabase Auth
  if (!user) return { user: null, roles: [] as AppRole[] };

  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);

  const roles = (data ?? []).map((r: { role: string }) => r.role as AppRole);
  return { user, roles };
}

/** Server-side guard for layouts/pages. Real security is still enforced by RLS in the database. */
export async function requireRole(locale: string, allowed: AppRole[]) {
  const session = await getSession();
  if (!session.user) redirect({ href: "/login", locale });
  if (!session.roles.some((r) => allowed.includes(r))) redirect({ href: "/", locale });
  return session;
}

export async function requireUser(locale: string) {
  const session = await getSession();
  if (!session.user) redirect({ href: "/login", locale });
  return session;
}
