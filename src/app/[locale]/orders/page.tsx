import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { tr } from "@/lib/i18n-fields";
import { formatDate, formatTND } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";

type OrderRow = {
  id: string;
  order_number: number;
  status: string;
  total: number;
  created_at: string;
  store: { name_ar: string; name_fr: string } | null;
};

export default async function OrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ placed?: string }>;
}) {
  const { locale } = await params;
  const { placed } = await searchParams;
  setRequestLocale(locale);
  await requireUser(locale);
  const t = await getTranslations("Orders");
  const s = await getTranslations("OrderStatus");

  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("id, order_number, status, total, created_at, store:stores(name_ar, name_fr)")
    .order("created_at", { ascending: false })
    .limit(50);
  const orders = (data ?? []) as unknown as OrderRow[];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      {placed && <p className="rounded-xl bg-green-50 px-4 py-3 font-medium text-green-800">✅ {t("placed")}</p>}

      {orders.length === 0 ? (
        <p className="py-10 text-center text-stone-500">{t("empty")}</p>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="block rounded-2xl border border-stone-200 bg-white p-4 shadow-sm hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{o.store ? tr(o.store, "name", locale) : "—"}</p>
                    <p className="text-xs text-stone-500">
                      {t("number", { n: o.order_number })} · {formatDate(o.created_at, locale)}
                    </p>
                  </div>
                  <StatusBadge status={o.status} label={s(o.status)} />
                </div>
                <p className="mt-2 text-sm font-semibold">{formatTND(o.total, locale)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
