"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { applyMerchant, type FormState } from "@/lib/merchant-actions";

const input =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200";

export default function MerchantApplyForm() {
  const t = useTranslations("Merchant");
  const [state, action, pending] = useActionState<FormState, FormData>(applyMerchant, undefined);

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold">{t("applyTitle")}</h1>
      <p className="text-sm text-stone-600">{t("applyIntro")}</p>
      <form action={action} className="space-y-4">
        <label className="block text-sm font-medium">
          {t("businessName")}
          <input name="businessName" required minLength={2} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("taxId")}
          <input name="taxId" dir="ltr" className={`${input} mt-1 text-start`} />
        </label>
        <label className="block text-sm font-medium">
          {t("phone")}
          <input name="phone" type="tel" required dir="ltr" placeholder="22 123 456" className={`${input} mt-1 text-start`} />
        </label>
        {state?.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {t(`errors.${state.error}`)}
          </p>
        )}
        <button disabled={pending} className="w-full rounded-xl bg-orange-600 px-4 py-3 font-semibold text-white disabled:opacity-60">
          {t("applySubmit")}
        </button>
      </form>
    </div>
  );
}
