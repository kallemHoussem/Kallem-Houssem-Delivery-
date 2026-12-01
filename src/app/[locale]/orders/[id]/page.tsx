import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { tr } from "@/lib/i18n-fields";
import { formatDate, formatTND } from "@/lib/format";
import { cancelOrder } from "@/lib/customer-actions";
import StatusBadge from "@/components/StatusBadge";
import OrderLive from "@/components/OrderLive";
import ReviewForm from "@/components/ReviewForm";
import LiveDriverMap from "@/components/LiveDriverMapLoader";

const STEPS = ["placed", "accepted", "preparing", "ready", "picked_up", "delivered"];

type Order = {
  id: string;
  order_number: number;
  status: string;
  subtotal: number;
  delivery_fee: number;
  service_fee: number;
  total: number;
  delivery_mode: string;
  delivery_address: string;
  customer_note: string | null;
  created_at: string;
  store: { name_ar: string; name_fr: string; phone: string | null } | null;
  items: { id: string; name_ar: string; name_fr: string; quantity: number; line_total: number }[];
};

export default async function OrderPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireUser(locale);
  const t = await getTranslations("Orders");
  const s = await getTranslations("OrderStatus");
  const c = await getTranslations("Common");

  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, order_number, status, subtotal, delivery_fee, service_fee, total, delivery_mode, delivery_address, customer_note, created_at, store:stores(name_ar, name_fr, phone), items:order_items(id, name_ar, name_fr, quantity, line_total)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const order = data as unknown as Order;

  const [{ data: review }, { data: driverRows }] = await Promise.all([
    supabase.from("reviews").select("id").eq("order_id", id).maybeSingle(),
    ["ready", "picked_up"].includes(order.status)
      ? supabase.rpc("order_driver_info", { _order_id: id })
      : Promise.resolve({ data: null }),
  ]);
  const driver = (driverRows as { full_name: string; phone: string; vehicle_type: string }[] | null)?.[0];

  const stepIndex = STEPS.indexOf(order.status);
  const ended = order.status === "cancelled" || order.status === "rejected";

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <OrderLive orderId={order.id} />

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("number", { n: order.order_number })}</h1>
          <p className="text-sm text-stone-500">
            {order.store ? tr(order.store, "name", locale) : ""} · {formatDate(order.created_at, locale)}
          </p>
        </div>
        <StatusBadge status={order.status} label={s(order.status)} />
      </div>

      {ended ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 font-medium text-red-700">{s(order.status)}</p>
      ) : (
        <ol className="grid grid-cols-6 gap-1 text-center text-[11px]">
          {STEPS.map((step, i) => (
            <li key={step} className="space-y-1">
              <div className={`h-2 rounded-full ${i <= stepIndex ? "bg-orange-600" : "bg-stone-200"}`} />
              <span className={i <= stepIndex ? "font-semibold text-stone-900" : "text-stone-400"}>{s(step)}</span>
            </li>
          ))}
        </ol>
      )}

      {driver && (
        <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <h2 className="font-bold">🛵 {t("driver")}</h2>
          <p className="text-sm">{driver.full_name}</p>
          <a href={`tel:${driver.phone}`} dir="ltr" className="text-sm font-semibold text-orange-700">{driver.phone}</a>
          <LiveDriverMap orderId={order.id} waitingLabel={c("loading")} />
        </section>
      )}

      <section className="space-y-2 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">{t("items")}</h2>
        <ul className="divide-y divide-stone-100 text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between py-2">
              <span>{i.quantity} × {tr(i, "name", locale)}</span>
              <span className="font-medium">{formatTND(i.line_total, locale)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1 border-t border-stone-100 pt-2 text-sm">
          <div className="flex justify-between"><dt className="text-stone-600">{c("subtotal")}</dt><dd>{formatTND(order.subtotal, locale)}</dd></div>
          <div className="flex justify-between"><dt className="text-stone-600">{c("deliveryFee")}</dt><dd>{formatTND(order.delivery_fee, locale)}</dd></div>
          {Number(order.service_fee) > 0 && (
            <div className="flex justify-between"><dt className="text-stone-600">{c("serviceFee")}</dt><dd>{formatTND(order.service_fee, locale)}</dd></div>
          )}
          <div className="flex justify-between text-base font-extrabold"><dt>{c("total")}</dt><dd>{formatTND(order.total, locale)}</dd></div>
        </dl>
        <p className="text-xs text-stone-500">💵 {t("cod")}</p>
      </section>

      <section className="space-y-1 rounded-2xl border border-stone-200 bg-white p-4 text-sm shadow-sm">
        <h2 className="font-bold">{t("address")}</h2>
        <p>{order.delivery_address}</p>
        {order.customer_note && <p className="text-stone-500">{order.customer_note}</p>}
        <p className="text-xs text-stone-500">
          {order.delivery_mode === "platform" ? t("byPlatform") : t("byStore")}
        </p>
        {order.store?.phone && (
          <a href={`tel:${order.store.phone}`} dir="ltr" className="inline-block pt-1 font-semibold text-orange-700">
            📞 {t("callStore")}
          </a>
        )}
      </section>

      {order.status === "placed" && (
        <form action={cancelOrder}>
          <input type="hidden" name="orderId" value={order.id} />
          <button className="w-full rounded-xl border border-red-300 px-4 py-3 font-semibold text-red-700 hover:bg-red-50">
            {t("cancel")}
          </button>
        </form>
      )}

      {order.status === "delivered" && !review && (
        <section className="space-y-2 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <h2 className="font-bold">{t("reviewTitle")}</h2>
          <ReviewForm orderId={order.id} />
        </section>
      )}
    </div>
  );
}
