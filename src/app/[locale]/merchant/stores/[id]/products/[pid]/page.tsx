import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { requireStore } from "@/lib/merchant";
import { tr } from "@/lib/i18n-fields";
import ProductForm from "@/components/ProductForm";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ locale: string; id: string; pid: string }>;
}) {
  const { locale, id, pid } = await params;
  setRequestLocale(locale);
  const { store } = await requireStore(locale, id);
  const t = await getTranslations("Merchant");

  const supabase = await createClient();
  const [{ data: product }, { data: cats }] = await Promise.all([
    supabase.from("products").select("*").eq("id", pid).eq("store_id", id).maybeSingle(),
    supabase.from("categories").select("id, name_ar, name_fr").eq("store_id", id).order("sort_order"),
  ]);
  if (!product) notFound();
  const categories = (cats ?? []).map((cat: { id: string; name_ar: string; name_fr: string }) => ({
    id: cat.id,
    label: tr(cat, "name", locale),
  }));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h2 className="text-xl font-bold">{t("edit")}</h2>
      <ProductForm locale={locale} storeId={id} storeType={store.type} categories={categories} product={product} />
    </div>
  );
}
