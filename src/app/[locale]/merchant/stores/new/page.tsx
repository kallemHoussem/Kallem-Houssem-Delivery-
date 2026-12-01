import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { requireUser } from "@/lib/session";
import { getMerchant } from "@/lib/merchant";
import StoreForm from "@/components/StoreForm";

export default async function NewStorePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user } = await requireUser(locale);
  const t = await getTranslations("Merchant");

  const merchant = await getMerchant(user!.id);
  if (!merchant || merchant.status !== "approved") redirect({ href: "/merchant", locale });

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">{t("addStore")}</h1>
      <StoreForm locale={locale} />
    </div>
  );
}
