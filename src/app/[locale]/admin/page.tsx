import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { formatTND } from "@/lib/format";
import { Link } from "@/i18n/navigation";

type Summary = {
  counts: {
    pending_merchants: number;
    pending_stores: number;
    pending_products: number;
    pending_drivers: number;
    active_orders: number;
    delivered_orders: number;
    total_users: number;
    online_drivers: number;
  };
  revenue_30d: {
    orders: number;
    gmv: number;
    commissions: number;
    service_fees: number;
    delivery_fees: number;
    driver_earnings: number;
    platform_revenue: number;
  };
  revenue_all: {
    orders: number;
    gmv: number;
    commissions: number;
    service_fees: number;
    delivery_fees: number;
    driver_earnings: number;
    platform_revenue: number;
  };
};

export default async function AdminOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Admin.overview");
  const supabase = await createClient();

  const { data } = await supabase.rpc("admin_dashboard_summary");
  const summary = data as Summary | null;

  if (!summary) {
    return <p className="text-sm text-stone-500">{t("loadError")}</p>;
  }

  const c = summary.counts;
  const pendingTotal =
    c.pending_merchants + c.pending_stores + c.pending_products + c.pending_drivers;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/approvals" className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm hover:border-orange-400">
          <div className="text-xs font-medium text-stone-500">{t("pendingApprovals")}</div>
          <div className="mt-1 text-3xl font-extrabold text-orange-600">{pendingTotal}</div>
          <div className="mt-2 text-xs text-stone-500">
            {t("pendingBreakdown", {
              m: c.pending_merchants,
              s: c.pending_stores,
              p: c.pending_products,
              d: c.pending_drivers,
            })}
          </div>
        </Link>

        <Link href="/admin/orders" className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm hover:border-orange-400">
          <div className="text-xs font-medium text-stone-500">{t("activeOrders")}</div>
          <div className="mt-1 text-3xl font-extrabold">{c.active_orders}</div>
          <div className="mt-2 text-xs text-stone-500">{t("deliveredTotal", { n: c.delivered_orders })}</div>
        </Link>

        <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="text-xs font-medium text-stone-500">{t("onlineDrivers")}</div>
          <div className="mt-1 text-3xl font-extrabold text-green-700">{c.online_drivers}</div>
        </div>

        <Link href="/admin/users" className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm hover:border-orange-400">
          <div className="text-xs font-medium text-stone-500">{t("totalUsers")}</div>
          <div className="mt-1 text-3xl font-extrabold">{c.total_users}</div>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {[
          { title: t("last30d"), rev: summary.revenue_30d },
          { title: t("allTime"), rev: summary.revenue_all },
        ].map((block) => (
          <section key={block.title} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold">{block.title}</h2>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-stone-500">{t("ordersCount")}</dt>
                <dd className="font-bold">{block.rev.orders}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">{t("gmv")}</dt>
                <dd className="font-bold">{formatTND(block.rev.gmv, locale)}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">{t("commissions")}</dt>
                <dd className="font-bold">{formatTND(block.rev.commissions, locale)}</dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">{t("driverEarnings")}</dt>
                <dd className="font-bold">{formatTND(block.rev.driver_earnings, locale)}</dd>
              </div>
              <div className="col-span-2 border-t border-stone-100 pt-2">
                <dt className="text-xs text-stone-500">{t("platformRevenue")}</dt>
                <dd className="text-lg font-extrabold text-orange-600">
                  {formatTND(block.rev.platform_revenue, locale)}
                </dd>
              </div>
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
