import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/session";
import { STORE_TYPES } from "@/lib/store-types";
import StoreCard, { type StoreRow } from "@/components/StoreCard";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, types, { user }] = await Promise.all([
    getTranslations("Home"),
    getTranslations("StoreTypes"),
    getSession(),
  ]);

  const supabase = await createClient();
  const { data } = await supabase
    .from("stores")
    .select("id, slug, type, name_ar, name_fr, is_open, rating_avg, rating_count, prep_time_min, delivery_mode, min_order_amount, logo_url")
    .eq("status", "approved")
    .order("is_open", { ascending: false })
    .order("rating_avg", { ascending: false })
    .limit(6);
  const stores = (data ?? []) as unknown as StoreRow[];

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-orange-500 to-orange-700 p-8 text-white shadow-lg">
        <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{t("title")}</h1>
        <p className="mt-3 max-w-xl text-orange-50">{t("subtitle")}</p>
        <Link
          href={user ? "/stores" : "/signup"}
          className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-bold text-orange-700"
        >
          {user ? t("browse") : t("cta")}
        </Link>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {STORE_TYPES.map(({ key, icon }) => (
          <Link
            key={key}
            href={`/stores?type=${key}`}
            className="rounded-2xl border border-stone-200 bg-white p-4 text-center shadow-sm transition hover:shadow-md"
          >
            <div className="text-3xl">{icon}</div>
            <div className="mt-2 text-sm font-semibold">{types(key)}</div>
          </Link>
        ))}
        <Link
          href={user ? "/parcels" : "/signup"}
          className="rounded-2xl border border-stone-200 bg-white p-4 text-center shadow-sm transition hover:shadow-md"
        >
          <div className="text-3xl">📦</div>
          <div className="mt-2 text-sm font-semibold">{types("parcels")}</div>
        </Link>
      </section>

      {stores.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">{t("popular")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {stores.map((s) => (
              <StoreCard key={s.id} store={s} locale={locale} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
