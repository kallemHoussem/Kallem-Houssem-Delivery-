import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSession } from "@/lib/session";
import { signOut } from "@/lib/auth-actions";
import { createClient } from "@/lib/supabase/server";
import LocaleSwitcher from "./LocaleSwitcher";

export default async function SiteHeader() {
  const [t, locale, { user, roles }] = await Promise.all([
    getTranslations("Common"),
    getLocale(),
    getSession(),
  ]);

  let cartCount = 0;
  if (user) {
    const supabase = await createClient();
    const { data } = await supabase.from("cart_items").select("quantity");
    cartCount = (data ?? []).reduce((n: number, r: { quantity: number }) => n + r.quantity, 0);
  }

  return (
    <header className="sticky top-0 z-[1100] border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="text-lg font-extrabold text-orange-600">
          {t("appName")}
        </Link>
        <nav className="flex flex-wrap items-center gap-1.5 text-sm">
          <LocaleSwitcher />
          {user ? (
            <>
              <Link href="/cart" className="relative rounded-full px-3 py-1 hover:bg-stone-100" aria-label={t("cart")}>
                🛒
                {cartCount > 0 && (
                  <span className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-orange-600 px-1 text-xs font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </Link>
              {roles.some((r) => r === "admin" || r === "super_admin") && (
                <Link href="/admin" className="rounded-full px-3 py-1 hover:bg-stone-100">
                  🛡️ {t("adminSpace")}
                </Link>
              )}
              {roles.some((r) => r === "merchant_owner" || r === "merchant_staff") && (
                <Link href="/merchant" className="rounded-full px-3 py-1 hover:bg-stone-100">
                  🏪 {t("merchantSpace")}
                </Link>
              )}
              {roles.includes("driver") && (
                <Link href="/driver" className="rounded-full px-3 py-1 hover:bg-stone-100">
                  🛵 {t("driverSpace")}
                </Link>
              )}
              <Link href="/parcels" className="rounded-full px-3 py-1 hover:bg-stone-100">
                📦 {t("parcels")}
              </Link>
              <Link href="/orders" className="rounded-full px-3 py-1 hover:bg-stone-100">
                {t("orders")}
              </Link>
              <Link href="/account" className="rounded-full px-3 py-1 hover:bg-stone-100">
                {t("account")}
              </Link>
              <form action={signOut}>
                <input type="hidden" name="locale" value={locale} />
                <button className="rounded-full bg-stone-900 px-3 py-1 font-medium text-white">{t("logout")}</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-3 py-1 hover:bg-stone-100">
                {t("login")}
              </Link>
              <Link href="/signup" className="rounded-full bg-orange-600 px-3 py-1 font-medium text-white hover:bg-orange-700">
                {t("signup")}
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
