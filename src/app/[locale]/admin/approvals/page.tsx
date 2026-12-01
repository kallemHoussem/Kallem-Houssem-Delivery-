import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { setApproval } from "@/lib/admin-actions";
import { tr } from "@/lib/i18n-fields";
import { formatDate, formatTND } from "@/lib/format";

function ApprovalActions({
  entity,
  id,
  status,
  t,
}: {
  entity: "merchant" | "store" | "product" | "driver";
  id: string;
  status: string;
  t: (k: string) => string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {status !== "approved" && (
        <form action={setApproval}>
          <input type="hidden" name="entity" value={entity} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value="approved" />
          <button className="rounded-lg bg-green-700 px-3 py-1 text-xs font-medium text-white hover:bg-green-800">
            {t("approve")}
          </button>
        </form>
      )}
      {status !== "rejected" && (
        <form action={setApproval}>
          <input type="hidden" name="entity" value={entity} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value="rejected" />
          <button className="rounded-lg border border-red-300 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50">
            {t("reject")}
          </button>
        </form>
      )}
      {entity !== "product" && status === "approved" && (
        <form action={setApproval}>
          <input type="hidden" name="entity" value={entity} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value="suspended" />
          <button className="rounded-lg border border-stone-300 px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100">
            {t("suspend")}
          </button>
        </form>
      )}
    </div>
  );
}

export default async function AdminApprovalsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Admin.approvals");
  const tTypes = await getTranslations("StoreTypes");
  const supabase = await createClient();

  const [merchantsRes, storesRes, productsRes, driversRes] = await Promise.all([
    supabase
      .from("merchants")
      .select("id, business_name, tax_id, phone, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("stores")
      .select("id, name_fr, name_ar, type, address_line, delivery_mode, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("products")
      .select("id, name_fr, name_ar, price, status, created_at, stores(name_fr, name_ar)")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("drivers")
      .select("id, vehicle_type, vehicle_plate, license_number, id_doc_path, license_doc_path, status, created_at, profiles(full_name, phone)")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const drivers = driversRes.data ?? [];
  const docPaths = drivers
    .flatMap((d) => [d.id_doc_path, d.license_doc_path])
    .filter((p): p is string => Boolean(p));
  const signedMap = new Map<string, string>();
  if (docPaths.length > 0) {
    const { data: signed } = await supabase.storage
      .from("driver-documents")
      .createSignedUrls(docPaths, 60 * 15);
    for (const row of signed ?? []) {
      if (row.path && row.signedUrl) signedMap.set(row.path, row.signedUrl);
    }
  }

  return (
    <div className="space-y-8">
      {/* Drivers */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("drivers")}</h2>
        <div className="space-y-2">
          {drivers.length === 0 ? (
            <p className="text-sm text-stone-500">{t("empty")}</p>
          ) : (
            drivers.map((d) => {
              const prof = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
              const idUrl = d.id_doc_path ? signedMap.get(d.id_doc_path) : undefined;
              const licUrl = d.license_doc_path ? signedMap.get(d.license_doc_path) : undefined;
              return (
                <div key={d.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
                  <div className="space-y-1 text-sm">
                    <div className="font-bold">
                      {prof?.full_name ?? "—"} · <span className="font-normal text-stone-500">{prof?.phone ?? "—"}</span>
                    </div>
                    <div className="text-xs text-stone-600">
                      {d.vehicle_type} {d.vehicle_plate ? `(${d.vehicle_plate})` : ""} · {t(`status.${d.status}`)} · {formatDate(d.created_at, locale)}
                    </div>
                    <div className="flex gap-3 text-xs">
                      {idUrl && (
                        <a href={idUrl} target="_blank" rel="noreferrer" className="text-orange-600 underline">
                          {t("viewIdDoc")}
                        </a>
                      )}
                      {licUrl && (
                        <a href={licUrl} target="_blank" rel="noreferrer" className="text-orange-600 underline">
                          {t("viewLicenseDoc")}
                        </a>
                      )}
                    </div>
                  </div>
                  <ApprovalActions entity="driver" id={d.id} status={d.status} t={t} />
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Merchants */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("merchants")}</h2>
        <div className="space-y-2">
          {(merchantsRes.data ?? []).map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
              <div className="space-y-1 text-sm">
                <div className="font-bold">{m.business_name}</div>
                <div className="text-xs text-stone-600">
                  {m.phone ?? "—"} {m.tax_id ? `· MF: ${m.tax_id}` : ""} · {t(`status.${m.status}`)}
                </div>
              </div>
              <ApprovalActions entity="merchant" id={m.id} status={m.status} t={t} />
            </div>
          ))}
        </div>
      </section>

      {/* Stores */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("stores")}</h2>
        <div className="space-y-2">
          {(storesRes.data ?? []).map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
              <div className="space-y-1 text-sm">
                <div className="font-bold">
                  {tr(s, "name", locale)} · <span className="font-normal text-stone-500">{tTypes(s.type)}</span>
                </div>
                <div className="text-xs text-stone-600">
                  {s.address_line} · {s.delivery_mode} · {t(`status.${s.status}`)}
                </div>
              </div>
              <ApprovalActions entity="store" id={s.id} status={s.status} t={t} />
            </div>
          ))}
        </div>
      </section>

      {/* Products */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("products")}</h2>
        <div className="space-y-2">
          {(productsRes.data ?? []).map((p) => {
            const st = Array.isArray(p.stores) ? p.stores[0] : p.stores;
            return (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
                <div className="space-y-1 text-sm">
                  <div className="font-bold">
                    {tr(p, "name", locale)} · <span className="text-orange-600">{formatTND(p.price, locale)}</span>
                  </div>
                  <div className="text-xs text-stone-600">
                    {st ? tr(st, "name", locale) : "—"} · {t(`status.${p.status}`)}
                  </div>
                </div>
                <ApprovalActions entity="product" id={p.id} status={p.status} t={t} />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
