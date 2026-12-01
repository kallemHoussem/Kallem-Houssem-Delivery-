import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { requireStore } from "@/lib/merchant";
import { setOrderStatus } from "@/lib/merchant-actions";
import { tr } from "@/lib/i18n-fields";
import { formatDate, formatTND } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";
import StoreOrdersLive from "@/components/StoreOrdersLive";

type Order = {
  id: string;
  order_number: number;
  status: string;
  total: number;
  delivery_mode: string;
  payment_method: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  customer_note: string | null;
  created_at: string;
  estimated_ready_at: string | null;
  items: { id: string; name_ar: string; name_fr: string; quantity: number }[];
};

const ACTIONS: Record<string, { status: string; key: string; primary?: boolean }[]> = {
  placed: [
    { status: "accepted", key: "accept", primary: true },
    { status: "rejected", key: "reject" },
  ],
  accepted: [
    { status: "preparing", key: "startPreparing", primary: true },
    { status: "cancelled", key: "cancel" },
  ],
  preparing: [
    { status: "ready", key: "markReady", primary: true },
    { status: "cancelled", key: "cancel" },
  ],
  ready: [
    { status: "picked_up", key: "outForDelivery", primary: true },
    { status: "cancelled", key: "cancel" },
  ],
  picked_up: [{ status: "delivered", key: "markDelivered", primary: true }],
};

export default async function StoreOrdersPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStore(locale, id);
  const t = await getTranslations("Merchant");
  const s = await getTranslations("OrderStatus");

  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, order_number, status, total, delivery_mode, payment_method, customer_name, customer_phone, delivery_address, customer_note, created_at, estimated_ready_at, items:order_items(id, name_ar, name_fr, quantity)")
    .eq("store_id", id)
    .order("created_at", { ascending: false })
    .limit(100);
  const orders = (data ?? []) as unknown as Order[];

  const fresh = orders.filter((o) => o.status === "placed");
  const active = orders.filter((o) => ["accepted", "preparing", "ready", "picked_up"].includes(o.status));
  const done = orders.filter((o) => ["delivered", "cancelled", "rejected"].includes(o.status)).slice(0, 20);

  const card = (o: Order) => {
    const actions = (ACTIONS[o.status] ?? []).filter(
      // Platform-managed delivery: pickup/delivery belong to the driver flow.
      (a) => !(o.delivery_mode === "platform" && (a.status === "picked_up" || a.status === "delivered")),
    );
    return (
      <li key={o.id} className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-bold">#{o.order_number} · {formatTND(o.total, locale)}</p>
            <p className="text-xs text-stone-500">{formatDate(o.created_at, locale)}</p>
          </div>
          <StatusBadge status={o.status} label={s(o.status)} />
        </div>

        <ul className="text-sm">
          {o.items.map((i) => (
            <li key={i.id}>{i.quantity} × {tr(i, "name", locale)}</li>
          ))}
        </ul>

        <div className="space-y-0.5 rounded-xl bg-stone-50 p-3 text-sm">
          <p className="font-medium">{o.customer_name}</p>
          <a href={`tel:${o.customer_phone}`} dir="ltr" className="font-semibold text-orange-700">{o.customer_phone}</a>
          <p className="text-stone-600">{o.delivery_address}</p>
          {o.customer_note && <p className="text-stone-500">“{o.customer_note}”</p>}
        </div>

        <p className="text-xs text-stone-500">
          {o.delivery_mode === "platform" ? `🛵 ${t("deliveryByDriver")}` : `🏪 ${t("deliveryByStore")}`}
          {o.delivery_mode === "store" && o.payment_method === "cod" && ` · 💵 ${t("cashToCollect", { amount: formatTND(o.total, locale) })}`}
          {o.estimated_ready_at && ["accepted", "preparing"].includes(o.status) && ` · ⏱ ${formatDate(o.estimated_ready_at, locale)}`}
        </p>

        {o.delivery_mode === "platform" && ["ready", "picked_up"].includes(o.status) && (
          <p className="text-xs font-medium text-indigo-700">
            {o.status === "ready" ? t("waitingDriver") : t("withDriver")}
          </p>
        )}

        {actions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {actions.map((a) => (
              <form key={a.status} action={setOrderStatus}>
                <input type="hidden" name="orderId" value={o.id} />
                <input type="hidden" name="status" value={a.status} />
                <button
                  className={`rounded-full px-5 py-2 text-sm font-bold ${
                    a.primary ? "bg-orange-600 text-white" : "border border-red-300 text-red-700"
                  }`}
                >
                  {t(`actions.${a.key}`)}
                </button>
              </form>
            ))}
          </div>
        )}
      </li>
    );
  };

  const section = (title: string, list: Order[]) =>
    list.length > 0 && (
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{title} ({list.length})</h2>
        <ul className="grid gap-3 lg:grid-cols-2">{list.map(card)}</ul>
      </section>
    );

  return (
    <div className="space-y-6">
      <StoreOrdersLive storeId={id} labelOn={t("soundOn")} labelOff={t("soundOff")} />
      {orders.length === 0 && <p className="py-10 text-center text-stone-500">{t("noOrders")}</p>}
      {section(t("sectionNew"), fresh)}
      {section(t("sectionActive"), active)}
      {section(t("sectionDone"), done)}
    </div>
  );
}
