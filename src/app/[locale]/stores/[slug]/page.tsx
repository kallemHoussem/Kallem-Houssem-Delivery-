import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { tr } from "@/lib/i18n-fields";
import { formatTND } from "@/lib/format";
import { storeIcon } from "@/lib/store-types";
import QtyForm from "@/components/QtyForm";

type Product = {
  id: string;
  category_id: string | null;
  name_ar: string;
  name_fr: string;
  description_ar: string | null;
  description_fr: string | null;
  price: number;
  is_available: boolean;
  track_stock: boolean;
  stock_qty: number;
  image_url: string | null;
};

export default async function StorePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Stores");
  const types = await getTranslations("StoreTypes");
  const c = await getTranslations("Common");
  const { user } = await getSession();

  const supabase = await createClient();
  const { data: store } = await supabase
    .from("stores")
    .select("*")
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();
  if (!store) notFound();

  const [{ data: categories }, { data: productRows }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name_ar, name_fr, sort_order")
      .eq("store_id", store.id)
      .eq("is_active", true)
      .order("sort_order"),
    supabase
      .from("products")
      .select("id, category_id, name_ar, name_fr, description_ar, description_fr, price, is_available, track_stock, stock_qty, image_url")
      .eq("store_id", store.id)
      .order("name_fr"),
  ]);
  const products = (productRows ?? []) as unknown as Product[];

  const qty = new Map<string, number>();
  let cartCount = 0;
  if (user) {
    const { data: items } = await supabase.from("cart_items").select("product_id, quantity");
    for (const i of (items ?? []) as { product_id: string; quantity: number }[]) {
      qty.set(i.product_id, i.quantity);
      cartCount += i.quantity;
    }
  }

  const groups: { id: string; title: string; items: Product[] }[] = [];
  for (const cat of (categories ?? []) as { id: string; name_ar: string; name_fr: string }[]) {
    const items = products.filter((p) => p.category_id === cat.id);
    if (items.length) groups.push({ id: cat.id, title: tr(cat, "name", locale), items });
  }
  const known = new Set((categories ?? []).map((x: { id: string }) => x.id));
  const others = products.filter((p) => !p.category_id || !known.has(p.category_id));
  if (others.length) groups.push({ id: "other", title: t("other"), items: others });

  const btn = "grid size-9 place-items-center rounded-full bg-stone-900 text-lg font-bold text-white disabled:opacity-40";

  return (
    <div className="space-y-6 pb-24">
      <section className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        {store.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={store.logo_url} alt="" className="size-16 shrink-0 rounded-2xl object-cover" />
        ) : (
          <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-orange-100 text-4xl">{storeIcon(store.type)}</div>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold">{tr(store, "name", locale)}</h1>
          <p className="text-sm text-stone-500">
            {types(store.type)} · {store.rating_count > 0 ? `⭐ ${Number(store.rating_avg).toFixed(1)} (${store.rating_count})` : t("new")} ·{" "}
            {store.prep_time_min} {c("minutes")}
          </p>
          {tr(store, "description", locale) && <p className="mt-1 text-sm text-stone-600">{tr(store, "description", locale)}</p>}
          <p className="mt-1 text-xs text-stone-500">
            {store.delivery_mode === "platform"
              ? t("deliveryPlatform")
              : `${t("deliveryStore")} · ${formatTND(store.store_delivery_fee ?? 0, locale)}`}
            {Number(store.min_order_amount) > 0 && ` · ${t("minOrder")} ${formatTND(store.min_order_amount, locale)}`}
          </p>
        </div>
      </section>

      {!store.is_open && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">{t("closedNotice")}</p>
      )}

      {groups.length === 0 && <p className="py-10 text-center text-stone-500">{t("noProducts")}</p>}

      {groups.map((g) => (
        <section key={g.id} className="space-y-2">
          <h2 className="text-lg font-bold">{g.title}</h2>
          <ul className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white shadow-sm">
            {g.items.map((p) => {
              const q = qty.get(p.id) ?? 0;
              const soldOut = !p.is_available || (p.track_stock && p.stock_qty <= 0);
              const canAdd = store.is_open && !soldOut && (!p.track_stock || q < p.stock_qty);
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    {p.image_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image_url} alt="" className="mb-2 h-24 w-40 max-w-full rounded-xl object-cover" />
                    )}
                    <p className="font-semibold">{tr(p, "name", locale)}</p>
                    {tr(p, "description", locale) && <p className="text-xs text-stone-500">{tr(p, "description", locale)}</p>}
                    <p className="mt-1 text-sm font-bold text-orange-700">{formatTND(p.price, locale)}</p>
                  </div>
                  {!user ? (
                    <Link href="/login" className="shrink-0 rounded-full border border-stone-300 px-3 py-1.5 text-xs font-semibold">
                      {t("loginToOrder")}
                    </Link>
                  ) : soldOut ? (
                    <span className="shrink-0 text-xs font-semibold text-stone-400">{t("unavailable")}</span>
                  ) : q > 0 ? (
                    <div className="flex shrink-0 items-center gap-2" dir="ltr">
                      <QtyForm productId={p.id} quantity={q - 1} className={btn}>−</QtyForm>
                      <span className="min-w-5 text-center font-bold">{q}</span>
                      <QtyForm productId={p.id} quantity={q + 1} className={btn} disabled={!canAdd}>+</QtyForm>
                    </div>
                  ) : (
                    <QtyForm
                      productId={p.id}
                      quantity={1}
                      disabled={!canAdd}
                      className="shrink-0 rounded-full bg-orange-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
                    >
                      {t("add")}
                    </QtyForm>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {cartCount > 0 && (
        <Link
          href="/cart"
          className="fixed inset-x-4 bottom-4 z-20 mx-auto max-w-md rounded-full bg-orange-600 px-6 py-4 text-center font-bold text-white shadow-xl"
        >
          🛒 {t("viewCart")} ({cartCount})
        </Link>
      )}
    </div>
  );
}
