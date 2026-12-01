"use client";

import { useActionState, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { placeCheckout, type CheckoutState } from "@/lib/customer-actions";
import { formatTND } from "@/lib/format";
import LocationPicker from "./LocationPickerLoader";

type Quote = {
  subtotal: number;
  delivery_total: number;
  service_fee: number;
  total: number;
  zone_min_order: number;
  stores: { store_id: string; below_min: boolean; min_order_amount: number }[];
};

const input =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200";

export default function CheckoutForm({
  locale,
  defaults,
}: {
  locale: string;
  defaults: { name: string; phone: string };
}) {
  const t = useTranslations("Checkout");
  const c = useTranslations("Common");
  const e = useTranslations("CheckoutErrors");
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeCheckout, undefined);

  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [key, setKey] = useState("");

  useEffect(() => setKey(crypto.randomUUID()), []);

  useEffect(() => {
    if (!pos) return;
    let cancelled = false;
    createClient()
      .rpc("quote_cart", { _lat: pos.lat, _lng: pos.lng })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setQuote(null);
          setQuoteError(error.message);
        } else {
          setQuote(data as Quote);
          setQuoteError(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pos]);

  const belowMin =
    !!quote && (quote.stores.some((s) => s.below_min) || quote.subtotal < quote.zone_min_order);
  const canSubmit = !!pos && !!quote && !belowMin && !!key && !pending;

  const errorKey = state?.error ?? (quoteError === "outside_delivery_zone" ? quoteError : null);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="key" value={key} />
      <input type="hidden" name="lat" value={pos?.lat ?? ""} />
      <input type="hidden" name="lng" value={pos?.lng ?? ""} />
      <input type="hidden" name="payment" value="cod" />

      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="font-bold">{t("contact")}</h2>
        <label className="block text-sm font-medium">
          {c("fullName")}
          <input name="name" required minLength={2} defaultValue={defaults.name} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {c("phoneRequired")}
          <input
            name="phone"
            type="tel"
            required
            dir="ltr"
            defaultValue={defaults.phone.replace("+216", "")}
            placeholder="22 123 456"
            className={`${input} mt-1 text-start`}
          />
        </label>
      </section>

      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="font-bold">{t("address")}</h2>
        <p className="text-sm text-stone-600">{t("pickOnMap")}</p>
        <LocationPicker onChange={(lat, lng) => setPos({ lat, lng })} locateLabel={t("useMyLocation")} />
        <label className="block text-sm font-medium">
          {t("addressLine")}
          <input name="address" required minLength={5} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("addressDetails")}
          <input name="details" className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("note")}
          <textarea name="note" rows={2} className={`${input} mt-1`} />
        </label>
      </section>

      <section className="space-y-2 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="font-bold">{t("payment")}</h2>
        <p className="rounded-xl bg-orange-50 px-4 py-3 text-sm font-medium text-orange-800">💵 {t("cod")}</p>
      </section>

      <section className="space-y-2 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <h2 className="font-bold">{t("summary")}</h2>
        {quote ? (
          <dl className="space-y-1 text-sm">
            <Row label={c("subtotal")} value={formatTND(quote.subtotal, locale)} />
            <Row label={c("deliveryFee")} value={formatTND(quote.delivery_total, locale)} />
            {quote.service_fee > 0 && <Row label={c("serviceFee")} value={formatTND(quote.service_fee, locale)} />}
            <div className="mt-2 flex justify-between border-t border-stone-200 pt-2 text-base font-extrabold">
              <dt>{c("total")}</dt>
              <dd>{formatTND(quote.total, locale)}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-stone-500">{t("pickFirst")}</p>
        )}
        {belowMin && <p className="text-sm font-medium text-red-700">{e("below_minimum")}</p>}
        {errorKey && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {e(errorKey)}
          </p>
        )}
      </section>

      <button
        disabled={!canSubmit}
        className="w-full rounded-xl bg-orange-600 px-4 py-4 text-lg font-bold text-white hover:bg-orange-700 disabled:opacity-50"
      >
        {pending ? t("placing") : t("placeOrder")}
      </button>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-stone-600">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
