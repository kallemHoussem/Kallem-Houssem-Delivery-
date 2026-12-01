import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { tr } from "@/lib/i18n-fields";
import {
  CommissionRuleForm,
  SettingRowForm,
  StoreCommissionForm,
  ZoneForm,
} from "@/components/AdminForms";

const EDITABLE_SETTINGS: { key: string; type: "number" | "boolean" }[] = [
  { key: "default_commission_rate", type: "number" },
  { key: "driver_share_of_delivery_fee", type: "number" },
  { key: "driver_offer_radius_km", type: "number" },
  { key: "driver_offer_timeout_seconds", type: "number" },
  { key: "service_fee", type: "number" },
  { key: "auto_approve_products", type: "boolean" },
  { key: "cod_enabled", type: "boolean" },
  { key: "online_payments_enabled", type: "boolean" },
];

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Admin.settings");
  const supabase = await createClient();

  const [zonesRes, rulesRes, storesRes, settingsRes] = await Promise.all([
    supabase
      .from("delivery_zones")
      .select("id, city, name_fr, name_ar, base_fee, included_km, per_km_fee, surge_multiplier, min_order_amount, free_delivery_threshold, is_active")
      .order("name_fr"),
    supabase
      .from("commission_rules")
      .select("id, store_type, rate, is_active")
      .order("store_type"),
    supabase
      .from("stores")
      .select("id, name_fr, name_ar, commission_rate_override")
      .eq("status", "approved")
      .order("name_fr"),
    supabase.from("platform_settings").select("key, value"),
  ]);

  const settingsMap = new Map<string, unknown>(
    (settingsRes.data ?? []).map((s) => [s.key, s.value]),
  );

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("zonesTitle")}</h2>
        <div className="space-y-3">
          {(zonesRes.data ?? []).map((z) => (
            <ZoneForm key={z.id} zone={z} label={`${z.city} — ${tr(z, "name", locale)}`} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("commissionsTitle")}</h2>
        <div className="space-y-2">
          {(rulesRes.data ?? []).map((r) => (
            <CommissionRuleForm key={r.id} rule={r} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("storeOverridesTitle")}</h2>
        <div className="space-y-2">
          {(storesRes.data ?? []).map((s) => (
            <StoreCommissionForm
              key={s.id}
              store={{
                id: s.id,
                name: tr(s, "name", locale),
                commission_rate_override: s.commission_rate_override,
              }}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("platformTitle")}</h2>
        <div className="space-y-2">
          {EDITABLE_SETTINGS.map((s) => (
            <SettingRowForm
              key={s.key}
              settingKey={s.key}
              label={t(`keys.${s.key}`)}
              type={s.type}
              value={settingsMap.get(s.key)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
