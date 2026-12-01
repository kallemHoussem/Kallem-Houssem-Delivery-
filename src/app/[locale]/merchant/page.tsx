import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { getMerchant, listMyStores } from "@/lib/merchant";
import { tr } from "@/lib/i18n-fields";
import { storeIcon } from "@/lib/store-types";
import MerchantApplyForm from "@/components/MerchantApplyForm";

export default async function MerchantHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user } = await requireUser(locale);
  const t = await getTranslations("Merchant");

  const merchant = await getMerchant(user!.id);
  const stores = await listMyStores(user!.id, merchant?.status === "approved" ? merchant.id : undefined);

  if (!merchant && stores.length === 0) return <MerchantApplyForm />;

  if (merchant && merchant.status !== "approved" && stores.length === 0) {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
        <div className="text-4xl">{merchant.status === "pending" ? "⏳" : "⛔"}</div>
        <h1 className="text-xl font-bold">{t(`status.${merchant.status}`)}</h1>
        <p className="text-sm text-stone-600">{t(`statusText.${merchant.status}`)}</p>
        <p className="text-sm font-semibold">{merchant.business_name}</p>
      </div>
    );
  }

  // Number of orders waiting for a decision, per store.
  const supabase = await createClient();
  const { data: waiting } = await supabase
    .from("orders")
    .select("store_id")
    .eq("status", "placed")
    .in("store_id", stores.map((s) => s.id));
  const counts = new Map<string, number>();
  for (const r of (waiting ?? []) as { store_id: string }[]) counts.set(r.store_id, (counts.get(r.store_id) ?? 0) + 1);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          {merchant && <p className="text-sm text-stone-500">{merchant.business_name}</p>}
        </div>
        {merchant?.status === "approved" && (
          <Link href="/merchant/stores/new" className="rounded-full bg-orange-600 px-4 py-2 text-sm font-semibold text-white">
            + {t("addStore")}
          </Link>
        )}
      </div>

      {stores.length === 0 ? (
        <p className="py-10 text-center text-stone-500">{t("noStores")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {stores.map((s) => (
            <li key={s.id}>
              <Link
                href={`/merchant/stores/${s.id}/orders`}
                className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm hover:shadow-md"
              >
                <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-orange-100 text-2xl">{storeIcon(s.type)}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{tr(s, "name", locale)}</p>
                  <p className="text-xs text-stone-500">{t(`status.${s.status}`)}</p>
                </div>
                {(counts.get(s.id) ?? 0) > 0 && (
                  <span className="rounded-full bg-orange-600 px-2.5 py-1 text-xs font-bold text-white">
                    {t("newOrders", { n: counts.get(s.id) ?? 0 })}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
