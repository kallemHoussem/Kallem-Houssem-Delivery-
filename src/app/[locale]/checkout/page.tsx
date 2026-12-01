import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import CheckoutForm from "@/components/CheckoutForm";

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user } = await requireUser(locale);
  const t = await getTranslations("Checkout");

  const supabase = await createClient();
  const [{ data: profile }, { count }] = await Promise.all([
    supabase.from("profiles").select("full_name, phone").eq("id", user!.id).single(),
    supabase.from("cart_items").select("id", { count: "exact", head: true }),
  ]);
  if (!count) redirect({ href: "/cart", locale });

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <CheckoutForm locale={locale} defaults={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "" }} />
    </div>
  );
}
