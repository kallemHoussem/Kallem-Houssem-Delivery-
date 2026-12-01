import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStore } from "@/lib/merchant";
import { addCategory, adjustStock, deleteCategory, deleteProduct, toggleProduct } from "@/lib/merchant-actions";
import { tr } from "@/lib/i18n-fields";
import { formatTND } from "@/lib/format";
import ConfirmForm from "@/components/ConfirmForm";

type Product = {
  id: string;
  category_id: string | null;
  name_ar: string;
  name_fr: string;
  price: number;
  image_url: string | null;
  is_available: boolean;
  track_stock: boolean;
  stock_qty: number;
};

export default async function ProductsPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireStore(locale, id);
  const t = await getTranslations("Merchant");
  const c = await getTranslations("Common");

  const supabase = await createClient();
  const [{ data: cats }, { data: prods }] = await Promise.all([
    supabase.from("categories").select("id, name_ar, name_fr, sort_order").eq("store_id", id).order("sort_order"),
    supabase
      .from("products")
      .select("id, category_id, name_ar, name_fr, price, image_url, is_available, track_stock, stock_qty")
      .eq("store_id", id)
      .order("name_fr"),
  ]);
  const categories = (cats ?? []) as { id: string; name_ar: string; name_fr: string }[];
  const products = (prods ?? []) as unknown as Product[];

  const known = new Set(categories.map((x) => x.id));
  const groups = [
    ...categories.map((cat) => ({ id: cat.id, title: tr(cat, "name", locale), items: products.filter((p) => p.category_id === cat.id) })),
    { id: "none", title: t("noCategory"), items: products.filter((p) => !p.category_id || !known.has(p.category_id)) },
  ].filter((g) => g.items.length > 0);

  const small = "rounded-full border border-stone-300 px-2.5 py-1 text-xs font-bold hover:bg-stone-100";
  const input = "min-w-0 flex-1 rounded-xl border border-stone-300 px-3 py-2 text-sm outline-none focus:border-orange-500";

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Link href={`/merchant/stores/${id}/products/new`} className="rounded-full bg-orange-600 px-5 py-2 text-sm font-bold text-white">
          + {t("addProduct")}
        </Link>
      </div>

      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">{t("categories")}</h2>
        <ul className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <li key={cat.id} className="flex items-center gap-1 rounded-full bg-stone-100 ps-3 text-sm">
              {tr(cat, "name", locale)}
              <ConfirmForm action={deleteCategory} message={t("deleteCategoryConfirm")} label="✕" className="px-2 py-1 text-stone-500 hover:text-red-700">
                <input type="hidden" name="categoryId" value={cat.id} />
              </ConfirmForm>
            </li>
          ))}
        </ul>
        <form action={addCategory} className="flex flex-wrap gap-2">
          <input type="hidden" name="storeId" value={id} />
          <input name="nameFr" required placeholder={t("nameFr")} className={input} />
          <input name="nameAr" required dir="rtl" placeholder={t("nameAr")} className={input} />
          <button className="rounded-full bg-stone-900 px-4 py-2 text-sm font-semibold text-white">{t("addCategory")}</button>
        </form>
      </section>

      {products.length === 0 && <p className="py-10 text-center text-stone-500">{t("noProducts")}</p>}

      {groups.map((g) => (
        <section key={g.id} className="space-y-2">
          <h2 className="text-lg font-bold">{g.title}</h2>
          <ul className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-white shadow-sm">
            {g.items.map((p) => (
              <li key={p.id} className="space-y-2 p-4">
                <div className="flex items-center gap-3">
                  {p.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image_url} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                  ) : (
                    <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-stone-100 text-2xl">🍽️</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className={`truncate font-semibold ${p.is_available ? "" : "text-stone-400 line-through"}`}>{tr(p, "name", locale)}</p>
                    <p className="text-sm font-bold text-orange-700">{formatTND(p.price, locale)}</p>
                  </div>
                  <Link href={`/merchant/stores/${id}/products/${p.id}`} className={small}>{t("edit")}</Link>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <form action={toggleProduct}>
                    <input type="hidden" name="productId" value={p.id} />
                    <input type="hidden" name="available" value={p.is_available ? "false" : "true"} />
                    <button className={small}>{p.is_available ? t("hide") : t("show")}</button>
                  </form>

                  {p.track_stock && (
                    <div className="flex items-center gap-1" dir="ltr">
                      <span className="me-1 font-semibold">{t("stock")}: {p.stock_qty}</span>
                      {[-1, 1, 10].map((d) => (
                        <form key={d} action={adjustStock}>
                          <input type="hidden" name="productId" value={p.id} />
                          <input type="hidden" name="delta" value={d} />
                          <button className={small}>{d > 0 ? `+${d}` : d}</button>
                        </form>
                      ))}
                    </div>
                  )}

                  <ConfirmForm action={deleteProduct} message={t("deleteConfirm")} label={c("delete")} className="rounded-full border border-red-200 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-50">
                    <input type="hidden" name="productId" value={p.id} />
                  </ConfirmForm>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
