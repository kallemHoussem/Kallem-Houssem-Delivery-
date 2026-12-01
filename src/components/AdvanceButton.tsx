"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { advanceDelivery, type DriverFormState } from "@/lib/driver-actions";

export default function AdvanceButton({
  deliveryId,
  status,
  label,
}: {
  deliveryId: string;
  status: "at_pickup" | "picked_up" | "delivered";
  label: string;
}) {
  const t = useTranslations("Driver");
  const [state, action, pending] = useActionState<DriverFormState, FormData>(advanceDelivery, undefined);

  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="deliveryId" value={deliveryId} />
      <input type="hidden" name="status" value={status} />
      <button disabled={pending} className="w-full rounded-xl bg-orange-600 px-4 py-4 text-lg font-bold text-white disabled:opacity-60">
        {label}
      </button>
      {state?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(`errors.${state.error}`)}
        </p>
      )}
    </form>
  );
}
