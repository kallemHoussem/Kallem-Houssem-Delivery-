import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { Link } from "@/i18n/navigation";
import PushOptIn from "@/components/PushOptIn";

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user, roles } = await requireUser(locale);
  const t = await getTranslations("Account");
  const c = await getTranslations("Common");
  const m = await getTranslations("Merchant");
  const dr = await getTranslations("Driver");

  // Reads through RLS: a user can only ever see their own profile row.
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone")
    .eq("id", user!.id)
    .single();

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h1 className="mb-4 text-2xl font-bold">{t("title")}</h1>
      <dl className="space-y-3 text-sm">
        <div><dt className="text-stone-500">{c("fullName")}</dt><dd className="font-medium">{profile?.full_name ?? "—"}</dd></div>
        <div><dt className="text-stone-500">{c("email")}</dt><dd className="font-medium" dir="ltr">{user!.email}</dd></div>
        <div><dt className="text-stone-500">{c("phone")}</dt><dd className="font-medium" dir="ltr">{profile?.phone ?? "—"}</dd></div>
        <div><dt className="text-stone-500">{t("roles")}</dt><dd className="font-medium">{roles.join(", ")}</dd></div>
      </dl>
      <Link href="/merchant" className="mt-5 block rounded-xl border border-stone-300 px-4 py-3 text-center text-sm font-semibold hover:bg-stone-50">
        🏪 {m("accountLink")}
      </Link>
      <Link href="/driver" className="mt-2 block rounded-xl border border-stone-300 px-4 py-3 text-center text-sm font-semibold hover:bg-stone-50">
        🛵 {dr("accountLink")}
      </Link>
      <div className="mt-3 flex justify-center">
        <PushOptIn userId={user!.id} label={t("pushEnable")} disableLabel={t("pushDisable")} errorLabel={t("pushError")} />
      </div>
    </div>
  );
}
