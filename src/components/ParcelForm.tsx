"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { createParcel, type ParcelState } from "@/lib/customer-actions";
import LocationPicker from "@/components/LocationPickerLoader";

export default function ParcelForm() {
  const t = useTranslations("Parcels");
  const [state, action, pending] = useActionState<ParcelState, FormData>(createParcel, undefined);
  const [pickup, setPickup] = useState<{ lat: number; lng: number }>({ lat: 37.2744, lng: 9.8739 });
  const [dropoff, setDropoff] = useState<{ lat: number; lng: number }>({ lat: 37.281, lng: 9.865 });

  return (
    <form action={action} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-bold">{t("newTitle")}</h2>

      <div className="space-y-2">
        <label className="block text-sm font-medium">
          {t("pickupAddress")}
          <input
            name="pickupAddress"
            required
            placeholder={t("pickupPlaceholder")}
            className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
        </label>
        <input type="hidden" name="pickupLat" value={pickup.lat} />
        <input type="hidden" name="pickupLng" value={pickup.lng} />
        <LocationPicker
          initial={pickup}
          locateLabel={t("locatePickup")}
          onChange={(lat, lng) => setPickup({ lat, lng })}
        />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium">
          {t("dropoffAddress")}
          <input
            name="dropoffAddress"
            required
            placeholder={t("dropoffPlaceholder")}
            className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
          />
        </label>
        <input type="hidden" name="dropoffLat" value={dropoff.lat} />
        <input type="hidden" name="dropoffLng" value={dropoff.lng} />
        <LocationPicker
          initial={dropoff}
          locateLabel={t("locateDropoff")}
          onChange={(lat, lng) => setDropoff({ lat, lng })}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          {t("recipientName")}
          <input name="recipientName" required className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        </label>
        <label className="block text-sm font-medium">
          {t("recipientPhone")}
          <input name="recipientPhone" required dir="ltr" placeholder="20123456" className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          {t("packageSize")}
          <select name="packageSize" className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm">
            <option value="small">{t("sizes.small")}</option>
            <option value="medium">{t("sizes.medium")}</option>
            <option value="large">{t("sizes.large")}</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          {t("description")}
          <input name="description" className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm" />
        </label>
      </div>

      {state?.ok && <p className="text-sm font-medium text-green-700">✓ {t("created")}</p>}
      {state?.error && <p className="text-sm font-medium text-red-600">{t(`errors.${state.error}`)}</p>}

      <button
        disabled={pending}
        className="w-full rounded-xl bg-orange-600 px-4 py-3 font-bold text-white hover:bg-orange-700 disabled:opacity-50"
      >
        {t("submit")}
      </button>
    </form>
  );
}
