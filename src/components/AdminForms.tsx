"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import {
  generateSettlement,
  saveCommissionRule,
  setStoreCommission,
  updateSetting,
  updateZone,
  type AdminFormState,
} from "@/lib/admin-actions";

function Feedback({ state }: { state: AdminFormState }) {
  const t = useTranslations("Admin");
  if (!state) return null;
  if (state.ok) return <span className="text-xs font-medium text-green-700">✓ {t("saved")}</span>;
  return <span className="text-xs font-medium text-red-600">{t("saveError")}</span>;
}

export function ZoneForm({
  zone,
  label,
}: {
  zone: {
    id: string;
    base_fee: number;
    included_km: number;
    per_km_fee: number;
    surge_multiplier: number;
    min_order_amount: number;
    free_delivery_threshold: number | null;
    is_active: boolean;
  };
  label: string;
}) {
  const t = useTranslations("Admin.settings");
  const [state, action, pending] = useActionState(updateZone, undefined);

  return (
    <form action={action} className="space-y-3 rounded-xl border border-stone-200 p-4">
      <input type="hidden" name="id" value={zone.id} />
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">{label}</span>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isActive" defaultChecked={zone.is_active} className="accent-orange-600" />
          {t("active")}
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-xs text-stone-600">
          {t("baseFee")}
          <input name="baseFee" type="number" step="0.001" defaultValue={zone.base_fee} className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-900" />
        </label>
        <label className="block text-xs text-stone-600">
          {t("includedKm")}
          <input name="includedKm" type="number" step="0.1" defaultValue={zone.included_km} className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-900" />
        </label>
        <label className="block text-xs text-stone-600">
          {t("perKmFee")}
          <input name="perKmFee" type="number" step="0.001" defaultValue={zone.per_km_fee} className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-900" />
        </label>
        <label className="block text-xs text-stone-600">
          {t("surge")}
          <input name="surge" type="number" step="0.05" defaultValue={zone.surge_multiplier} className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-900" />
        </label>
        <label className="block text-xs text-stone-600">
          {t("minOrder")}
          <input name="minOrder" type="number" step="0.001" defaultValue={zone.min_order_amount} className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-900" />
        </label>
        <label className="block text-xs text-stone-600">
          {t("freeThreshold")}
          <input name="freeThreshold" type="number" step="0.001" defaultValue={zone.free_delivery_threshold ?? ""} placeholder="—" className="mt-1 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-900" />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="rounded-lg bg-stone-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-50">
          {t("save")}
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function CommissionRuleForm({
  rule,
}: {
  rule: { id: string; store_type: string | null; rate: number; is_active: boolean };
}) {
  const t = useTranslations("Admin.settings");
  const tTypes = useTranslations("StoreTypes");
  const [state, action, pending] = useActionState(saveCommissionRule, undefined);

  return (
    <form action={action} className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 p-3">
      <input type="hidden" name="id" value={rule.id} />
      <input type="hidden" name="storeType" value={rule.store_type ?? ""} />
      <span className="min-w-28 text-sm font-semibold">
        {rule.store_type ? tTypes(rule.store_type) : t("globalRule")}
      </span>
      <input
        name="rate"
        type="number"
        step="0.5"
        min="0"
        max="50"
        defaultValue={rule.rate}
        className="w-24 rounded-lg border border-stone-300 px-2.5 py-1 text-sm"
      />
      <span className="text-xs text-stone-500">%</span>
      <label className="flex items-center gap-1.5 text-xs">
        <input type="checkbox" name="isActive" defaultChecked={rule.is_active} className="accent-orange-600" />
        {t("active")}
      </label>
      <button disabled={pending} className="rounded-lg bg-stone-900 px-3 py-1 text-xs font-medium text-white disabled:opacity-50">
        {t("save")}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function StoreCommissionForm({
  store,
}: {
  store: { id: string; name: string; commission_rate_override: number | null };
}) {
  const t = useTranslations("Admin.settings");
  const [state, action, pending] = useActionState(setStoreCommission, undefined);

  return (
    <form action={action} className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 p-3">
      <input type="hidden" name="storeId" value={store.id} />
      <span className="min-w-44 text-sm font-medium">{store.name}</span>
      <input
        name="rate"
        type="number"
        step="0.5"
        min="0"
        max="50"
        defaultValue={store.commission_rate_override ?? ""}
        placeholder={t("defaultPlaceholder")}
        className="w-28 rounded-lg border border-stone-300 px-2.5 py-1 text-sm"
      />
      <span className="text-xs text-stone-500">%</span>
      <button disabled={pending} className="rounded-lg bg-stone-900 px-3 py-1 text-xs font-medium text-white disabled:opacity-50">
        {t("save")}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function SettingRowForm({
  settingKey,
  label,
  type,
  value,
}: {
  settingKey: string;
  label: string;
  type: "number" | "boolean";
  value: unknown;
}) {
  const t = useTranslations("Admin.settings");
  const [state, action, pending] = useActionState(updateSetting, undefined);

  return (
    <form action={action} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 p-3">
      <input type="hidden" name="key" value={settingKey} />
      <input type="hidden" name="type" value={type} />
      <span className="text-sm font-medium">{label}</span>
      <div className="flex items-center gap-2">
        {type === "boolean" ? (
          <input type="checkbox" name="value" defaultChecked={Boolean(value)} className="h-4 w-4 accent-orange-600" />
        ) : (
          <input
            name="value"
            type="number"
            step="any"
            defaultValue={String(value ?? "")}
            className="w-28 rounded-lg border border-stone-300 px-2.5 py-1 text-sm"
          />
        )}
        <button disabled={pending} className="rounded-lg bg-stone-900 px-3 py-1 text-xs font-medium text-white disabled:opacity-50">
          {t("save")}
        </button>
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function GenerateSettlementForm({
  merchants,
  drivers,
  today,
  monthStart,
}: {
  merchants: { id: string; label: string }[];
  drivers: { id: string; label: string }[];
  today: string;
  monthStart: string;
}) {
  const t = useTranslations("Admin.finance");
  const [state, action, pending] = useActionState(generateSettlement, undefined);

  return (
    <form action={action} className="flex flex-wrap items-end gap-3 rounded-2xl border border-stone-200 bg-white p-4">
      <label className="text-xs text-stone-600">
        {t("payeeType")}
        <select name="payeeType" className="mt-1 block rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-900">
          <option value="merchant">{t("merchant")}</option>
          <option value="driver">{t("driver")}</option>
        </select>
      </label>
      <label className="text-xs text-stone-600">
        {t("payee")}
        <select name="payeeId" className="mt-1 block rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-900">
          {merchants.map((m) => (
            <option key={m.id} value={m.id}>
              🏪 {m.label}
            </option>
          ))}
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>
              🛵 {d.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs text-stone-600">
        {t("from")}
        <input name="periodStart" type="date" defaultValue={monthStart} className="mt-1 block rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-900" />
      </label>
      <label className="text-xs text-stone-600">
        {t("to")}
        <input name="periodEnd" type="date" defaultValue={today} className="mt-1 block rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-900" />
      </label>
      <button disabled={pending} className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50">
        {t("generate")}
      </button>
      {state?.ok && <span className="text-xs font-medium text-green-700">✓ {t("generated")}</span>}
      {state?.error && <span className="text-xs font-medium text-red-600">{t(`errors.${state.error}`)}</span>}
    </form>
  );
}
