import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { tr } from "@/lib/i18n-fields";
import { formatTND } from "@/lib/format";
import QtyForm from "@/components/QtyForm";

type Row = {
  id: string;
  quantity: number;
  product: {
    id: string;
    name_ar: string;
    name_fr: string;
    price: number;
    is_available: boolean;
    store: { id: string; slug: string; name_ar: string; name_fr: string; min_order_amount: number };
  };
};

export default async function CartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireUser(locale);
  const t = await getTranslations("Cart");
  const c = await getTranslations("Common");

  const supabase = await createClient();
  const { data } = await supabase
    .from("cart_items")
    .select("id, quantity, product:products(id, name_ar, name_fr, price, is_available, store:stores(id, slug, name_ar, name_fr, min_order_amount))");
  const rows = ((data ?? []) as unknown as Row[]).filter((r) => r.product);

  if (rows.length === 0) {
    return (
      <div className="space-y-4 py-16 text-center">
        <div className="text-5xl">🛒</div>
        <p className="text-stone-600">{t("empty")}</p>
        <Link href="/stores" className="inline-block rounded-full bg-orange-600 px-6 py-3 font-bold text-white">
          {t("discover")}
        </Link>
      </div>
    );
  }

  const byStore = new Map<string, { store: Row["product"]["store"]; items: Row[]; subtotal: number }>();
  for (const r of rows) {
    const s = r.product.store;
    const g = byStore.get(s.id) ?? { store: s, items: [], subtotal: 0 };
    g.items.push(r);
    g.subtotal += Number(r.product.price) * r.quantity;
    byStore.set(s.id, g);
  }
  const groups = [...byStore.values()];
  const total = groups.reduce((n, g) => n + g.subtotal, 0);
  const anyBelow = groups.some((g) => g.subtotal < Number(g.store.min_order_amount));
  const btn = "grid size-8 place-items-center rounded-full bg-stone-900 font-bold text-white";

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("title")}</h1>

      {groups.map((g) => (
        <section key={g.store.id} className="space-y-2 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <Link href={`/stores/${g.store.slug}`} className="font-bold text-orange-700">
            {tr(g.store, "name", locale)}
          </Link>
          <ul className="divide-y divide-stone-100">
            {g.items.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{tr(r.product, "name", locale)}</p>
                  <p className="text-sm text-stone-500">{formatTND(Number(r.product.price) * r.quantity, locale)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2" dir="ltr">
                  <QtyForm productId={r.product.id} quantity={r.quantity - 1} className={btn}>−</QtyForm>
                  <span className="min-w-5 text-center font-bold">{r.quantity}</span>
                  <QtyForm productId={r.product.id} quantity={r.quantity + 1} className={btn}>+</QtyForm>
                </div>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-stone-100 pt-2 text-sm">
            <span className="text-stone-600">{c("subtotal")}</span>
            <span className="font-semibold">{formatTND(g.subtotal, locale)}</span>
          </div>
          {g.subtotal < Number(g.store.min_order_amount) && (
            <p className="text-sm font-medium text-red-700">
              {t("belowMin", { amount: formatTND(g.store.min_order_amount, locale) })}
            </p>
          )}
        </section>
      ))}

      <div className="flex items-center justify-between rounded-2xl bg-stone-900 p-4 text-white">
        <span>{c("subtotal")}</span>
        <span className="text-lg font-extrabold">{formatTND(total, locale)}</span>
      </div>
      <p className="text-center text-xs text-stone-500">{t("feeNote")}</p>

      {anyBelow ? (
        <button disabled className="w-full rounded-xl bg-orange-600 px-4 py-4 text-lg font-bold text-white opacity-50">
          {t("checkout")}
        </button>
      ) : (
        <Link href="/checkout" className="block rounded-xl bg-orange-600 px-4 py-4 text-center text-lg font-bold text-white hover:bg-orange-700">
          {t("checkout")}
        </Link>
      )}
    </div>
  );
}
