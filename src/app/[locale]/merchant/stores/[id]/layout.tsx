import { getTranslations } from "next-intl/server";
import { requireStore } from "@/lib/merchant";
import { toggleStoreOpen } from "@/lib/merchant-actions";
import { tr } from "@/lib/i18n-fields";
import MerchantNav from "@/components/MerchantNav";

export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const { store } = await requireStore(locale, id);
  const t = await getTranslations("Merchant");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{tr(store, "name", locale)}</h1>
          <p className="text-sm text-stone-500">{t(`status.${store.status}`)}</p>
        </div>
        <form action={toggleStoreOpen}>
          <input type="hidden" name="storeId" value={store.id} />
          <input type="hidden" name="open" value={store.is_open ? "false" : "true"} />
          <button
            className={`rounded-full px-5 py-2 text-sm font-bold ${
              store.is_open ? "bg-green-600 text-white" : "bg-stone-300 text-stone-800"
            }`}
          >
            {store.is_open ? `● ${t("storeOpen")}` : `○ ${t("storeClosed")}`}
          </button>
        </form>
      </div>

      {store.status !== "approved" && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">{t("storePendingNotice")}</p>
      )}

      <MerchantNav storeId={store.id} />
      {children}
    </div>
  );
}
