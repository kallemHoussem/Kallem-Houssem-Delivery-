import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { setUserBlocked, setUserRole } from "@/lib/admin-actions";
import { formatDate } from "@/lib/format";
import type { AppRole } from "@/lib/roles";

const ASSIGNABLE_ROLES: AppRole[] = ["customer", "merchant_owner", "merchant_staff", "driver", "admin"];

export default async function AdminUsersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, { user: currentUser, roles: myRoles }] = await Promise.all([
    getTranslations("Admin.users"),
    getSession(),
  ]);
  const isSuper = myRoles.includes("super_admin");
  const supabase = await createClient();

  const [profilesRes, rolesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, phone, is_blocked, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("user_roles").select("user_id, role"),
  ]);

  const roleMap = new Map<string, AppRole[]>();
  for (const r of rolesRes.data ?? []) {
    const list = roleMap.get(r.user_id) ?? [];
    list.push(r.role as AppRole);
    roleMap.set(r.user_id, list);
  }

  return (
    <div className="space-y-3">
      {(profilesRes.data ?? []).map((p) => {
        const uRoles = roleMap.get(p.id) ?? [];
        const isSelf = p.id === currentUser?.id;
        return (
          <div key={p.id} className="space-y-2 rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm">
                <span className="font-bold">{p.full_name ?? "—"}</span>
                <span className="ms-2 text-stone-500">{p.phone ?? "—"}</span>
                {p.is_blocked && (
                  <span className="ms-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                    {t("blocked")}
                  </span>
                )}
                <div className="text-xs text-stone-400">{formatDate(p.created_at, locale)}</div>
              </div>
              {!isSelf && (
                <form action={setUserBlocked}>
                  <input type="hidden" name="userId" value={p.id} />
                  <input type="hidden" name="blocked" value={p.is_blocked ? "false" : "true"} />
                  <button
                    className={`rounded-lg px-3 py-1 text-xs font-medium ${
                      p.is_blocked
                        ? "bg-green-700 text-white"
                        : "border border-red-300 text-red-700 hover:bg-red-50"
                    }`}
                  >
                    {p.is_blocked ? t("unblock") : t("block")}
                  </button>
                </form>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {ASSIGNABLE_ROLES.filter((r) => r !== "admin" || isSuper).map((role) => {
                const has = uRoles.includes(role);
                return (
                  <form key={role} action={setUserRole}>
                    <input type="hidden" name="userId" value={p.id} />
                    <input type="hidden" name="role" value={role} />
                    <input type="hidden" name="grant" value={has ? "false" : "true"} />
                    <button
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        has
                          ? "bg-stone-900 text-white"
                          : "border border-stone-300 text-stone-500 hover:bg-stone-100"
                      }`}
                    >
                      {has ? `✓ ${role}` : `+ ${role}`}
                    </button>
                  </form>
                );
              })}
              {uRoles.includes("super_admin") && (
                <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-800">
                  super_admin
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
