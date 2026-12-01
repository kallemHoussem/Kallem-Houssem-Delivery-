"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { respondOffer } from "@/lib/driver-actions";
import { formatTND } from "@/lib/format";
import type { Offer } from "@/lib/driver";

export default function OfferCard({ offer, locale }: { offer: Offer; locale: string }) {
  const t = useTranslations("Driver");
  const router = useRouter();
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((new Date(offer.expires_at).getTime() - Date.now()) / 1000)));

  useEffect(() => {
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((new Date(offer.expires_at).getTime() - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(id);
        router.refresh();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [offer.expires_at, router]);

  const name = locale === "ar" ? offer.store_name_ar : offer.store_name_fr;

  return (
    <div className="space-y-3 rounded-2xl border-2 border-orange-500 bg-white p-4 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase text-orange-700">{t("offerTitle")}</p>
          <p className="text-lg font-extrabold">{name}</p>
          <p className="text-sm text-stone-600">{offer.store_address}</p>
        </div>
        <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-bold text-orange-800" dir="ltr">
          {left}s
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        <div className="rounded-xl bg-stone-50 p-2">
          <p className="text-xs text-stone-500">{t("offerFee")}</p>
          <p className="font-extrabold text-green-700">{formatTND(offer.driver_fee, locale)}</p>
        </div>
        <div className="rounded-xl bg-stone-50 p-2">
          <p className="text-xs text-stone-500">{t("offerPickup")}</p>
          <p className="font-bold" dir="ltr">{offer.pickup_km ?? "—"} km</p>
        </div>
        <div className="rounded-xl bg-stone-50 p-2">
          <p className="text-xs text-stone-500">{t("offerTrip")}</p>
          <p className="font-bold" dir="ltr">{offer.trip_km ?? "—"} km</p>
        </div>
      </div>

      {Number(offer.cash_total) > 0 && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
          💵 {t("offerCash", { amount: formatTND(offer.cash_total, locale) })}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        {(["false", "true"] as const).map((accept) => (
          <form key={accept} action={respondOffer}>
            <input type="hidden" name="deliveryId" value={offer.delivery_id} />
            <input type="hidden" name="accept" value={accept} />
            <button
              disabled={left === 0}
              className={`w-full rounded-xl px-4 py-4 text-lg font-bold disabled:opacity-40 ${
                accept === "true" ? "bg-orange-600 text-white" : "border border-stone-300 text-stone-700"
              }`}
            >
              {accept === "true" ? t("accept") : t("reject")}
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
