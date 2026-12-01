"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { registerDriver, type DriverFormState } from "@/lib/driver-actions";
import DriverDocUpload from "./DriverDocUpload";

const input =
  "w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200";

export default function DriverRegisterForm({
  locale,
  userId,
  defaults,
}: {
  locale: string;
  userId: string;
  defaults: { name: string; phone: string };
}) {
  const t = useTranslations("Driver");
  const [state, action, pending] = useActionState<DriverFormState, FormData>(registerDriver, undefined);

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold">{t("registerTitle")}</h1>
      <p className="text-sm text-stone-600">{t("registerIntro")}</p>

      <form action={action} className="space-y-4">
        <input type="hidden" name="locale" value={locale} />
        <label className="block text-sm font-medium">
          {t("fullName")}
          <input name="fullName" required minLength={2} defaultValue={defaults.name} className={`${input} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          {t("phone")}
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
        <label className="block text-sm font-medium">
          {t("vehicleType")}
          <select name="vehicleType" className={`${input} mt-1`} defaultValue="scooter">
            {(["bike", "scooter", "car", "van"] as const).map((v) => (
              <option key={v} value={v}>
                {t(`vehicle.${v}`)}
              </option>
            ))}
          </select>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            {t("plate")}
            <input name="plate" dir="ltr" className={`${input} mt-1 text-start`} />
          </label>
          <label className="block text-sm font-medium">
            {t("license")}
            <input name="license" dir="ltr" className={`${input} mt-1 text-start`} />
          </label>
        </div>

        <DriverDocUpload
          userId={userId}
          name="idDocPath"
          kind="id"
          label={t("idDoc")}
          doneLabel={t("uploaded")}
          busyLabel={t("uploading")}
          errorLabel={t("uploadError")}
        />
        <DriverDocUpload
          userId={userId}
          name="licenseDocPath"
          kind="license"
          label={t("licenseDoc")}
          doneLabel={t("uploaded")}
          busyLabel={t("uploading")}
          errorLabel={t("uploadError")}
        />

        {state?.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {t(`errors.${state.error}`)}
          </p>
        )}
        <button disabled={pending} className="w-full rounded-xl bg-orange-600 px-4 py-3 font-bold text-white disabled:opacity-60">
          {t("registerSubmit")}
        </button>
      </form>
    </div>
  );
}
