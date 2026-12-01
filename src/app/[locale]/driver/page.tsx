import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { getDriver, type ActiveDelivery, type Offer } from "@/lib/driver";
import { setAvailability } from "@/lib/driver-actions";
import { formatTND } from "@/lib/format";
import DriverRegisterForm from "@/components/DriverRegisterForm";
import DriverNav from "@/components/DriverNav";
import DriverLive from "@/components/DriverLive";
import GpsTracker from "@/components/GpsTracker";
import OfferCard from "@/components/OfferCard";
import AdvanceButton from "@/components/AdvanceButton";

const nav = (lat: number, lng: number) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;

export default async function DriverHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user } = await requireUser(locale);
  const t = await getTranslations("Driver");
  const supabase = await createClient();

  const driver = await getDriver(user!.id);

  if (!driver) {
    const { data: profile } = await supabase.from("profiles").select("full_name, phone").eq("id", user!.id).single();
    return (
      <DriverRegisterForm
        locale={locale}
        userId={user!.id}
        defaults={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "" }}
      />
    );
  }

  if (driver.status !== "approved") {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
        <div className="text-4xl">{driver.status === "pending" ? "⏳" : "⛔"}</div>
        <h1 className="text-xl font-bold">{t(`status.${driver.status}`)}</h1>
        <p className="text-sm text-stone-600">{t(`statusText.${driver.status}`)}</p>
      </div>
    );
  }

  const [{ data: activeData }, { data: offerData }] = await Promise.all([
    supabase.rpc("driver_active_delivery"),
    supabase.rpc("driver_pending_offers"),
  ]);
  const active = (activeData as ActiveDelivery | null) ?? null;
  const offers = ((offerData as Offer[] | null) ?? []) as Offer[];
  const online = driver.availability !== "offline";
  const storeName = (a: ActiveDelivery) => (locale === "ar" ? a.store_name_ar : a.store_name_fr);

  const link = "rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold hover:bg-stone-100";

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <DriverNav />

      <div className="flex flex-wrap items-center justify-between gap-3">
        {driver.availability === "busy" ? (
          <span className="rounded-full bg-indigo-100 px-5 py-2 font-bold text-indigo-800">🛵 {t("busy")}</span>
        ) : (
          <form action={setAvailability}>
            <input type="hidden" name="online" value={online ? "false" : "true"} />
            <button
              className={`rounded-full px-6 py-3 text-lg font-extrabold ${
                online ? "bg-green-600 text-white" : "bg-stone-300 text-stone-800"
              }`}
            >
              {online ? `● ${t("online")}` : `○ ${t("offline")}`}
            </button>
          </form>
        )}
        <DriverLive driverId={driver.id} labelOn={t("soundOn")} labelOff={t("soundOff")} />
      </div>

      {online && (
        <GpsTracker
          driverId={driver.id}
          orderId={active?.order_id ?? null}
          allowSimulation={process.env.NODE_ENV !== "production"}
        />
      )}

      {active && (
        <section className="space-y-4 rounded-2xl border-2 border-indigo-500 bg-white p-5 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase text-indigo-700">{t("activeTitle")}</p>
              <p className="text-lg font-extrabold">{t("orderNumber", { n: active.order_number })}</p>
            </div>
            <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-bold text-green-800">
              {formatTND(active.driver_fee, locale)}
            </span>
          </div>

          <ol className="grid grid-cols-3 gap-1 text-center text-[11px]">
            {(["accepted", "at_pickup", "picked_up"] as const).map((s, i) => {
              const idx = ["accepted", "at_pickup", "picked_up"].indexOf(active.status);
              return (
                <li key={s} className="space-y-1">
                  <div className={`h-2 rounded-full ${i <= idx ? "bg-indigo-600" : "bg-stone-200"}`} />
                  <span className={i <= idx ? "font-semibold" : "text-stone-400"}>{t(`step.${s}`)}</span>
                </li>
              );
            })}
          </ol>

          {active.status !== "picked_up" ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-stone-50 p-3 text-sm">
                <p className="text-xs font-semibold text-stone-500">{t("toStore")}</p>
                <p className="font-bold">{storeName(active)}</p>
                <p className="text-stone-600">{active.store_address}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={nav(active.store_lat, active.store_lng)} target="_blank" rel="noreferrer" className={link}>
                  🧭 {t("navigate")}
                </a>
                {active.store_phone && (
                  <a href={`tel:${active.store_phone}`} dir="ltr" className={link}>
                    📞 {t("call")}
                  </a>
                )}
              </div>
              {active.order_status !== "ready" && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{t("waitingReady")}</p>
              )}
              {active.status === "accepted" ? (
                <AdvanceButton deliveryId={active.delivery_id} status="at_pickup" label={t("arrivedStore")} />
              ) : (
                <AdvanceButton deliveryId={active.delivery_id} status="picked_up" label={t("pickedUp")} />
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="rounded-xl bg-stone-50 p-3 text-sm">
                <p className="text-xs font-semibold text-stone-500">{t("toCustomer")}</p>
                <p className="font-bold">{active.customer_name}</p>
                <p className="text-stone-600">{active.customer_address}</p>
                {active.customer_note && <p className="mt-1 text-stone-500">“{active.customer_note}”</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={nav(active.customer_lat, active.customer_lng)} target="_blank" rel="noreferrer" className={link}>
                  🧭 {t("navigate")}
                </a>
                <a href={`tel:${active.customer_phone}`} dir="ltr" className={link}>
                  📞 {active.customer_phone}
                </a>
              </div>
              <p
                className={`rounded-xl px-4 py-3 text-center text-lg font-extrabold ${
                  Number(active.cash_total) > 0 ? "bg-amber-100 text-amber-900" : "bg-green-50 text-green-800"
                }`}
              >
                {Number(active.cash_total) > 0
                  ? `💵 ${t("cashToCollect", { amount: formatTND(active.cash_total, locale) })}`
                  : `✅ ${t("prepaid")}`}
              </p>
              <AdvanceButton deliveryId={active.delivery_id} status="delivered" label={t("delivered")} />
            </div>
          )}
        </section>
      )}

      {!active && online && offers.map((o) => <OfferCard key={o.delivery_id} offer={o} locale={locale} />)}

      {!active && online && offers.length === 0 && (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-white py-10 text-center text-stone-500">
          {t("waitingOffers")}
        </p>
      )}
      {!online && (
        <p className="rounded-2xl border border-dashed border-stone-300 bg-white py-10 text-center text-stone-500">
          {t("offlineHint")}
        </p>
      )}
    </div>
  );
}
