import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { getDriver } from "@/lib/driver";
import { formatDate, formatTND } from "@/lib/format";
import DriverNav from "@/components/DriverNav";

type Earnings = {
  deliveries: number;
  earnings: number;
  cash_collected: number;
  km: number;
  daily: { day: string; deliveries: number; earnings: number }[];
  recent: {
    delivered_at: string;
    order_number: number;
    driver_fee: number;
    payment_method: string;
    total: number;
    name_fr: string;
    name_ar: string;
  }[];
};

export default async function EarningsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ days?: string }>;
}) {
  const { locale } = await params;
  const { days } = await searchParams;
  setRequestLocale(locale);
  const { user } = await requireUser(locale);
  const t = await getTranslations("Driver");

  const driver = await getDriver(user!.id);
  const period = [7, 30, 90].includes(Number(days)) ? Number(days) : 7;

  let r: Earnings | null = null;
  if (driver) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("driver_earnings", { _days: period });
    r = data as Earnings | null;
  }

  const chip = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-medium ${active ? "border-orange-600 bg-orange-600 text-white" : "border-stone-300 bg-white"}`;

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <DriverNav />
      <div className="flex gap-2">
        {[7, 30, 90].map((d) => (
          <Link key={d} href={`/driver/earnings?days=${d}`} className={chip(period === d)}>
            {t("periodDays", { n: d })}
          </Link>
        ))}
      </div>

      {!r ? (
        <p className="py-10 text-center text-stone-500">{t("noDeliveries")}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            {[
              [t("earningsTotal"), formatTND(r.earnings, locale)],
              [t("deliveries"), String(r.deliveries)],
              [t("cashCollected"), formatTND(r.cash_collected, locale)],
              [t("km"), `${Number(r.km).toFixed(1)} km`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                <p className="text-xs text-stone-500">{label}</p>
                <p className="mt-1 text-lg font-extrabold">{value}</p>
              </div>
            ))}
          </div>

          {Number(r.cash_collected) > 0 && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">💵 {t("cashNote")}</p>
          )}

          <section className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-xs text-stone-500">
                <tr>
                  <th className="p-3 text-start">{t("date")}</th>
                  <th className="p-3 text-start">{t("deliveries")}</th>
                  <th className="p-3 text-start">{t("earningsTotal")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {r.daily.length === 0 && (
                  <tr><td colSpan={3} className="p-4 text-center text-stone-500">{t("noDeliveries")}</td></tr>
                )}
                {[...r.daily].reverse().map((d) => (
                  <tr key={d.day}>
                    <td className="p-3" dir="ltr">{d.day}</td>
                    <td className="p-3">{d.deliveries}</td>
                    <td className="p-3 font-semibold">{formatTND(d.earnings, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {r.recent.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-bold">{t("recent")}</h2>
              <ul className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white shadow-sm">
                {r.recent.map((x) => (
                  <li key={x.order_number} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <div>
                      <p className="font-semibold">#{x.order_number} · {locale === "ar" ? x.name_ar : x.name_fr}</p>
                      <p className="text-xs text-stone-500">{formatDate(x.delivered_at, locale)}</p>
                    </div>
                    <span className="font-bold text-green-700">{formatTND(x.driver_fee, locale)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
