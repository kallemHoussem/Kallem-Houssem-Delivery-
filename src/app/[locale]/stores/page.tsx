import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { STORE_TYPES, STORE_TYPE_KEYS } from "@/lib/store-types";
import StoreCard, { type StoreRow } from "@/components/StoreCard";

export default async function StoresPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  const { locale } = await params;
  const { q, type } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("Stores");
  const types = await getTranslations("StoreTypes");

  const supabase = await createClient();
  let query = supabase
    .from("stores")
    .select("id, slug, type, name_ar, name_fr, is_open, rating_avg, rating_count, prep_time_min, delivery_mode, min_order_amount, logo_url")
    .eq("status", "approved")
    .order("is_open", { ascending: false })
    .order("rating_avg", { ascending: false });

  const activeType = type && STORE_TYPE_KEYS.includes(type) ? type : undefined;
  if (activeType) query = query.eq("type", activeType);
  const term = (q ?? "").replace(/[%,()*\\]/g, " ").trim().slice(0, 50);
  if (term) query = query.or(`name_fr.ilike.%${term}%,name_ar.ilike.%${term}%`);

  const { data } = await query;
  const stores = (data ?? []) as unknown as StoreRow[];

  const chip = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-medium ${
      active ? "border-orange-600 bg-orange-600 text-white" : "border-stone-300 bg-white hover:bg-stone-100"
    }`;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("title")}</h1>

      <form className="flex gap-2">
        {activeType && <input type="hidden" name="type" value={activeType} />}
        <input
          name="q"
          defaultValue={term}
          placeholder={t("searchPlaceholder")}
          className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-4 py-3 outline-none focus:border-orange-500"
        />
        <button className="rounded-xl bg-orange-600 px-5 font-semibold text-white">🔍</button>
      </form>

      <div className="flex flex-wrap gap-2">
        <Link href="/stores" className={chip(!activeType)}>
          {t("all")}
        </Link>
        {STORE_TYPES.map(({ key, icon }) => (
          <Link key={key} href={`/stores?type=${key}`} className={chip(activeType === key)}>
            {icon} {types(key)}
          </Link>
        ))}
      </div>

      {stores.length === 0 ? (
        <p className="py-10 text-center text-stone-500">{t("empty")}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {stores.map((s) => (
            <StoreCard key={s.id} store={s} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}
