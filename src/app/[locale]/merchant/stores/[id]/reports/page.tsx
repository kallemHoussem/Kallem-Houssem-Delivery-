import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStore } from "@/lib/merchant";
import { formatTND } from "@/lib/format";

type Report = {
  delivered_orders: number;
  cancelled_orders: number;
  gross_sales: number;
  commission: number;
  delivery_fees_kept: number;
  net_earnings: number;
  cash_held_by_store: number;
  daily: { day: string; orders: number; sales: number; net: number }[];
};

export default async function ReportsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ days?: string }>;
}) {
  const { locale, id } = await params;
  const { days } = await searchParams;
  setRequestLocale(locale);
  await requireStore(locale, id);
  const t = await getTranslations("Merchant");

  const period = [7, 30, 90].includes(Number(days)) ? Number(days) : 7;
  const supabase = await createClient();
  const { data } = await supabase.rpc("merchant_report", { _store_id: id, _days: period });
  const r = data as Report | null;

  const chip = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-medium ${active ? "border-orange-600 bg-orange-600 text-white" : "border-stone-300 bg-white"}`;

  const cards: [string, string][] = r
    ? [
        [t("grossSales"), formatTND(r.gross_sales, locale)],
        [t("commission"), formatTND(r.commission, locale)],
        [t("netEarnings"), formatTND(r.net_earnings, locale)],
        [t("deliveredOrders"), String(r.delivered_orders)],
        [t("cancelledOrders"), String(r.cancelled_orders)],
        [t("deliveryKept"), formatTND(r.delivery_fees_kept, locale)],
      ]
    : [];

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {[7, 30, 90].map((d) => (
          <Link key={d} href={`/merchant/stores/${id}/reports?days=${d}`} className={chip(period === d)}>
            {t("lastDays", { n: d })}
          </Link>
        ))}
      </div>

      {!r ? (
        <p className="py-10 text-center text-stone-500">{t("noOrders")}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {cards.map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                <p className="text-xs text-stone-500">{label}</p>
                <p className="mt-1 text-lg font-extrabold">{value}</p>
              </div>
            ))}
          </div>

          {Number(r.cash_held_by_store) > 0 && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              💵 {t("cashHeldNote", { amount: formatTND(r.cash_held_by_store, locale), commission: formatTND(r.commission, locale) })}
            </p>
          )}

          <section className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-start text-xs text-stone-500">
                <tr>
                  <th className="p-3 text-start">{t("date")}</th>
                  <th className="p-3 text-start">{t("ordersCount")}</th>
                  <th className="p-3 text-start">{t("sales")}</th>
                  <th className="p-3 text-start">{t("net")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {r.daily.length === 0 && (
                  <tr><td colSpan={4} className="p-4 text-center text-stone-500">{t("noOrders")}</td></tr>
                )}
                {[...r.daily].reverse().map((d) => (
                  <tr key={d.day}>
                    <td className="p-3" dir="ltr">{d.day}</td>
                    <td className="p-3">{d.orders}</td>
                    <td className="p-3">{formatTND(d.sales, locale)}</td>
                    <td className="p-3 font-semibold">{formatTND(d.net, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <p className="text-xs text-stone-500">{t("reportNote")}</p>
        </>
      )}
    </div>
  );
}
