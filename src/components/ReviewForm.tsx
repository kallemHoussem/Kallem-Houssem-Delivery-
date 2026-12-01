"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { submitReview, type ReviewState } from "@/lib/customer-actions";

export default function ReviewForm({ orderId }: { orderId: string }) {
  const t = useTranslations("Review");
  const [state, action, pending] = useActionState<ReviewState, FormData>(submitReview, undefined);

  if (state?.ok) return <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">{t("thanks")}</p>;

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <fieldset className="flex gap-1 text-3xl" dir="ltr">
        <legend className="sr-only">{t("rating")}</legend>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer has-[:checked]:opacity-100 opacity-40 hover:opacity-100">
            <input type="radio" name="rating" value={n} required className="sr-only" defaultChecked={n === 5} />
            ⭐
          </label>
        ))}
      </fieldset>
      <textarea
        name="comment"
        rows={2}
        maxLength={500}
        placeholder={t("comment")}
        className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm outline-none focus:border-orange-500"
      />
      {state?.error && <p className="text-sm text-red-700">{t("error")}</p>}
      <button disabled={pending} className="rounded-full bg-stone-900 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
        {t("submit")}
      </button>
    </form>
  );
}
