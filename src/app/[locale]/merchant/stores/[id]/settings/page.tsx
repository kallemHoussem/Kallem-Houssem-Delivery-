import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { requireStore } from "@/lib/merchant";
import { saveHours } from "@/lib/merchant-actions";
import StoreForm from "@/components/StoreForm";

export default async function SettingsPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { store } = await requireStore(locale, id);
  const t = await getTranslations("Merchant");

  const supabase = await createClient();
  const { data } = await supabase.from("store_hours").select("day_of_week, opens_at, closes_at").eq("store_id", id);
  const hours = new Map<number, { opens_at: string; closes_at: string }>();
  for (const h of (data ?? []) as { day_of_week: number; opens_at: string; closes_at: string }[]) {
    hours.set(h.day_of_week, h);
  }
  const hhmm = (v?: string) => (v ? v.slice(0, 5) : "");
  const order = [1, 2, 3, 4, 5, 6, 0]; // Monday first
  const time = "rounded-xl border border-stone-300 px-3 py-2 text-sm";

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <StoreForm locale={locale} store={store} />

      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="font-bold">{t("hoursTitle")}</h2>
        <form action={saveHours} className="space-y-2">
          <input type="hidden" name="storeId" value={id} />
          {order.map((d) => {
            const h = hours.get(d);
            return (
              <div key={d} className="flex flex-wrap items-center gap-3 text-sm">
                <label className="flex w-32 items-center gap-2 font-medium">
                  <input type="checkbox" name={`open_${d}`} defaultChecked={!!h} />
                  {t(`days.${d}`)}
                </label>
                <input type="time" name={`from_${d}`} defaultValue={hhmm(h?.opens_at) || "09:00"} dir="ltr" className={time} />
                <span>→</span>
                <input type="time" name={`to_${d}`} defaultValue={hhmm(h?.closes_at) || "22:00"} dir="ltr" className={time} />
              </div>
            );
          })}
          <button className="mt-2 rounded-full bg-stone-900 px-5 py-2 text-sm font-semibold text-white">{t("saveHours")}</button>
        </form>
      </section>
    </div>
  );
}
