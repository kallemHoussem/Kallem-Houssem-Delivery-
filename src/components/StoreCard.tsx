import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { tr } from "@/lib/i18n-fields";
import { storeIcon } from "@/lib/store-types";

export type StoreRow = {
  id: string;
  slug: string;
  type: string;
  name_ar: string;
  name_fr: string;
  is_open: boolean;
  rating_avg: number;
  rating_count: number;
  prep_time_min: number;
  delivery_mode: string;
  min_order_amount: number;
  logo_url: string | null;
};

export default async function StoreCard({ store, locale }: { store: StoreRow; locale: string }) {
  const t = await getTranslations("Stores");
  const types = await getTranslations("StoreTypes");
  const c = await getTranslations("Common");

  return (
    <Link
      href={`/stores/${store.slug}`}
      className="block rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:shadow-md"
    >
      <div className="flex items-center gap-3">
        {store.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={store.logo_url} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
        ) : (
          <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-orange-100 text-3xl">
            {storeIcon(store.type)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold">{tr(store, "name", locale)}</h3>
          <p className="truncate text-xs text-stone-500">
            {types(store.type)} · {store.rating_count > 0 ? `⭐ ${Number(store.rating_avg).toFixed(1)}` : t("new")} ·{" "}
            {store.prep_time_min} {c("minutes")}
          </p>
          <p className="mt-0.5 text-xs text-stone-500">
            {store.delivery_mode === "platform" ? t("deliveryPlatform") : t("deliveryStore")}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
            store.is_open ? "bg-green-100 text-green-800" : "bg-stone-200 text-stone-600"
          }`}
        >
          {store.is_open ? c("open") : c("closed")}
        </span>
      </div>
    </Link>
  );
}
