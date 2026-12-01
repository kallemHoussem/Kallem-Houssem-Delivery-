"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { createStore, updateStore, type FormState } from "@/lib/merchant-actions";
import LocationPicker from "./LocationPickerLoader";
import ImageUpload from "./ImageUpload";

type Store = {
  id: string;
  name_fr: string;
  name_ar: string;
  description_fr: string | null;
  description_ar: string | null;
  address_line: string;
  lat: number;
  lng: number;
  phone: string | null;
  delivery_mode: "platform" | "store";
  store_delivery_fee: number | null;
  min_order_amount: number;
  prep_time_min: number;
  logo_url: string | null;
};

const input =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200";

export default function StoreForm({ locale, store }: { locale: string; store?: Store }) {
  const t = useTranslations("Merchant");
  const types = useTranslations("StoreTypes");
  const [state, action, pending] = useActionState<FormState, FormData>(store ? updateStore : createStore, undefined);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(store ? { lat: store.lat, lng: store.lng } : null);
  const [mode, setMode] = useState<"platform" | "store">(store?.delivery_mode ?? "platform");

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="locale" value={locale} />
      {store && <input type="hidden" name="storeId" value={store.id} />}
      <input type="hidden" name="lat" value={pos?.lat ?? ""} />
      <input type="hidden" name="lng" value={pos?.lng ?? ""} />

      {!store && (
        <label className="block text-sm font-medium">
          {t("storeType")}
          <select name="type" required className={`${input} mt-1`}>
            {(["restaurant", "grocery", "pharmacy", "retail"] as const).map((k) => (
              <option key={k} value={k}>
                {types(k)}
              </option>
            ))}
          </select>
        </label>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          {t("nameFr")}
          <input name="nameFr" required minLength={2} defaultValue={store?.name_fr} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("nameAr")}
          <input name="nameAr" required minLength={2} dir="rtl" defaultValue={store?.name_ar} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("descFr")}
          <textarea name="descFr" rows={2} defaultValue={store?.description_fr ?? ""} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("descAr")}
          <textarea name="descAr" rows={2} dir="rtl" defaultValue={store?.description_ar ?? ""} className={`${input} mt-1`} />
        </label>
      </div>

      {store && (
        <ImageUpload
          bucket="store-media"
          storeId={store.id}
          name="logoUrl"
          initialUrl={store.logo_url}
          label={t("logo")}
          busyLabel={t("uploading")}
          errorLabel={t("uploadError")}
        />
      )}

      <section className="space-y-3">
        <h2 className="font-bold">{t("location")}</h2>
        <p className="text-sm text-stone-600">{t("pickLocation")}</p>
        <LocationPicker onChange={(lat, lng) => setPos({ lat, lng })} locateLabel={t("useMyLocation")} initial={pos} />
        <label className="block text-sm font-medium">
          {t("address")}
          <input name="address" required minLength={5} defaultValue={store?.address_line} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("phone")}
          <input name="phone" type="tel" dir="ltr" defaultValue={store?.phone?.replace("+216", "") ?? ""} className={`${input} mt-1 text-start`} />
        </label>
      </section>

      <section className="space-y-3">
        <h2 className="font-bold">{t("deliveryMode")}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {(["platform", "store"] as const).map((m) => (
            <label key={m} className={`cursor-pointer rounded-xl border p-3 text-sm ${mode === m ? "border-orange-600 bg-orange-50" : "border-stone-300"}`}>
              <input type="radio" name="deliveryMode" value={m} checked={mode === m} onChange={() => setMode(m)} className="me-2" />
              {t(m === "platform" ? "modePlatform" : "modeStore")}
            </label>
          ))}
        </div>
        {mode === "store" && (
          <label className="block text-sm font-medium">
            {t("storeFee")}
            <input name="storeFee" inputMode="decimal" dir="ltr" defaultValue={store?.store_delivery_fee ?? 0} className={`${input} mt-1 text-start`} />
          </label>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            {t("minOrder")}
            <input name="minOrder" inputMode="decimal" required dir="ltr" defaultValue={store?.min_order_amount ?? 0} className={`${input} mt-1 text-start`} />
          </label>
          <label className="block text-sm font-medium">
            {t("prepTime")}
            <input name="prep" type="number" min={1} max={240} required dir="ltr" defaultValue={store?.prep_time_min ?? 20} className={`${input} mt-1 text-start`} />
          </label>
        </div>
      </section>

      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(`errors.${state.error}`)}
        </p>
      )}
      {state?.ok && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{t("saved")}</p>}

      <button disabled={pending || !pos} className="w-full rounded-xl bg-orange-600 px-4 py-3 font-bold text-white disabled:opacity-50">
        {store ? t("saveSettings") : t("createStore")}
      </button>
    </form>
  );
}
