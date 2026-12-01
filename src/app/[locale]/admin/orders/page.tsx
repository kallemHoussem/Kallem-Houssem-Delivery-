import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { assignDriver, redispatchOrder } from "@/lib/admin-actions";
import { formatDate, formatTND } from "@/lib/format";
import { tr } from "@/lib/i18n-fields";
import { Link } from "@/i18n/navigation";
import StatusBadge from "@/components/StatusBadge";

const STATUSES = ["all", "placed", "accepted", "preparing", "ready", "picked_up", "delivered", "cancelled", "rejected"] as const;

export default async function AdminOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { locale } = await params;
  const { status = "all" } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("Admin.orders");
  const tStatus = await getTranslations("OrderStatus");
  const supabase = await createClient();

  let q = supabase
    .from("orders")
    .select("id, order_number, status, delivery_mode, payment_method, total, commission_amount, driver_earning, customer_name, customer_phone, created_at, stores(name_fr, name_ar)")
    .order("created_at", { ascending: false })
    .limit(50);

  if (status !== "all" && STATUSES.includes(status as (typeof STATUSES)[number])) {
    q = q.eq("status", status);
  }

  const [{ data: orders }, { data: drivers }] = await Promise.all([
    q,
    supabase.from("drivers").select("id, availability, profiles(full_name)").eq("status", "approved"),
  ]);

  const driverList = (drivers ?? []).map((d) => {
    const prof = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
    return { id: d.id, label: `${prof?.full_name ?? d.id.slice(0, 8)} (${d.availability})` };
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={s === "all" ? "/admin/orders" : `/admin/orders?status=${s}`}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              status === s ? "bg-orange-600 text-white" : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {s === "all" ? t("all") : tStatus(s)}
          </Link>
        ))}
      </div>

      <div className="space-y-2">
        {(orders ?? []).length === 0 ? (
          <p className="text-sm text-stone-500">{t("empty")}</p>
        ) : (
          (orders ?? []).map((o) => {
            const st = Array.isArray(o.stores) ? o.stores[0] : o.stores;
            const canDispatch =
              o.delivery_mode === "platform" &&
              ["accepted", "preparing", "ready"].includes(o.status) &&
              driverList.length > 0;
            return (
              <div key={o.id} className="space-y-2 rounded-2xl border border-stone-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 text-sm">
                    <div className="flex items-center gap-2 font-bold">
                      <span>#{o.order_number}</span>
                      <StatusBadge status={o.status} label={tStatus(o.status)} />
                      <span className="font-normal text-stone-500">{st ? tr(st, "name", locale) : "—"}</span>
                    </div>
                    <div className="text-xs text-stone-600">
                      {o.customer_name} ({o.customer_phone}) · {o.delivery_mode} · {o.payment_method.toUpperCase()} · {formatDate(o.created_at, locale)}
                    </div>
                  </div>
                  <div className="text-end text-sm">
                    <div className="font-extrabold">{formatTND(o.total, locale)}</div>
                    <div className="text-xs text-stone-500">
                      {t("commission")}: {formatTND(o.commission_amount, locale)} · {t("driverFee")}: {formatTND(o.driver_earning, locale)}
                    </div>
                  </div>
                </div>

                {canDispatch && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-2">
                    <form action={assignDriver} className="flex items-center gap-1.5">
                      <input type="hidden" name="orderId" value={o.id} />
                      <select name="driverId" className="rounded-lg border border-stone-300 px-2 py-1 text-xs">
                        {driverList.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.label}
                          </option>
                        ))}
                      </select>
                      <button className="rounded-lg bg-stone-900 px-2.5 py-1 text-xs font-medium text-white">
                        {t("assignDriver")}
                      </button>
                    </form>
                    <form action={redispatchOrder}>
                      <input type="hidden" name="orderId" value={o.id} />
                      <button className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100">
                        {t("redispatch")}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
