import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { cancelParcel } from "@/lib/customer-actions";
import { formatDate, formatTND } from "@/lib/format";
import ParcelForm from "@/components/ParcelForm";

export default async function ParcelsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user } = await requireUser(locale);
  const t = await getTranslations("Parcels");
  const supabase = await createClient();

  const { data: parcels } = await supabase
    .from("parcels")
    .select("id, status, pickup_address, dropoff_address, recipient_name, recipient_phone, package_size, fee, created_at")
    .eq("customer_id", user!.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold">📦 {t("title")}</h1>
        <p className="text-sm text-stone-600">{t("subtitle")}</p>
      </div>

      <ParcelForm />

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("myParcels")}</h2>
        {(parcels ?? []).length === 0 ? (
          <p className="text-sm text-stone-500">{t("empty")}</p>
        ) : (
          <div className="space-y-2">
            {(parcels ?? []).map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-sm">
                <div className="space-y-1">
                  <div className="font-bold">
                    {p.pickup_address} → {p.dropoff_address}
                  </div>
                  <div className="text-xs text-stone-600">
                    {p.recipient_name} ({p.recipient_phone}) · {t(`sizes.${p.package_size}`)} · {t(`status.${p.status}`)} · {formatDate(p.created_at, locale)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-orange-600">{formatTND(p.fee, locale)}</span>
                  {p.status === "requested" && (
                    <form action={cancelParcel}>
                      <input type="hidden" name="parcelId" value={p.id} />
                      <button className="rounded-lg border border-red-300 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50">
                        {t("cancel")}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
