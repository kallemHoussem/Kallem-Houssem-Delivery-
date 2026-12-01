import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { advanceSettlement, processRefund } from "@/lib/admin-actions";
import { formatDate, formatTND } from "@/lib/format";
import { GenerateSettlementForm } from "@/components/AdminForms";

export default async function AdminFinancePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Admin.finance");
  const supabase = await createClient();

  const [settlementsRes, refundsRes, ledgerRes, merchantsRes, driversRes] = await Promise.all([
    supabase
      .from("settlements")
      .select("id, payee_type, merchant_id, driver_id, period_start, period_end, gross, commission, cash_held, net, status, reference, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("refunds")
      .select("id, order_id, amount, reason, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("ledger_entries")
      .select("id, account_type, entry_type, amount, memo, settlement_id, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("merchants").select("id, business_name").eq("status", "approved").order("business_name"),
    supabase.from("drivers").select("id, profiles(full_name)").eq("status", "approved"),
  ]);

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const monthStart = `${today.slice(0, 8)}01`;

  const merchants = (merchantsRes.data ?? []).map((m) => ({ id: m.id, label: m.business_name }));
  const drivers = (driversRes.data ?? []).map((d) => {
    const prof = Array.isArray(d.profiles) ? d.profiles[0] : d.profiles;
    return { id: d.id, label: prof?.full_name ?? d.id.slice(0, 8) };
  });

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("generateTitle")}</h2>
        <GenerateSettlementForm merchants={merchants} drivers={drivers} today={today} monthStart={monthStart} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("settlementsTitle")}</h2>
        <div className="space-y-2">
          {(settlementsRes.data ?? []).length === 0 ? (
            <p className="text-sm text-stone-500">{t("empty")}</p>
          ) : (
            (settlementsRes.data ?? []).map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-sm">
                <div className="space-y-1">
                  <div className="font-bold">
                    {t(s.payee_type)} · {s.period_start} → {s.period_end} · <span className="text-orange-600">{s.status}</span>
                  </div>
                  <div className="text-xs text-stone-600">
                    {t("gross")}: {formatTND(s.gross, locale)} · {t("commission")}: {formatTND(s.commission, locale)} · {t("cashHeld")}: {formatTND(s.cash_held, locale)} · <strong>{t("net")}: {formatTND(s.net, locale)}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {s.status === "draft" && (
                    <form action={advanceSettlement}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="status" value="approved" />
                      <button className="rounded-lg bg-stone-900 px-3 py-1 text-xs font-medium text-white">
                        {t("approve")}
                      </button>
                    </form>
                  )}
                  {s.status === "approved" && (
                    <form action={advanceSettlement} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="status" value="paid" />
                      <input name="reference" placeholder={t("refPlaceholder")} className="w-32 rounded-lg border border-stone-300 px-2 py-1 text-xs" />
                      <button className="rounded-lg bg-green-700 px-3 py-1 text-xs font-medium text-white">
                        {t("markPaid")}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("refundsTitle")}</h2>
        <div className="space-y-2">
          {(refundsRes.data ?? []).length === 0 ? (
            <p className="text-sm text-stone-500">{t("empty")}</p>
          ) : (
            (refundsRes.data ?? []).map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-sm">
                <div>
                  <div className="font-bold">
                    {formatTND(r.amount, locale)} · {r.status}
                  </div>
                  <div className="text-xs text-stone-600">
                    {r.reason} · {formatDate(r.created_at, locale)}
                  </div>
                </div>
                {r.status === "requested" && (
                  <div className="flex gap-1.5">
                    <form action={processRefund}>
                      <input type="hidden" name="refundId" value={r.id} />
                      <input type="hidden" name="status" value="processed" />
                      <button className="rounded-lg bg-green-700 px-3 py-1 text-xs font-medium text-white">
                        {t("process")}
                      </button>
                    </form>
                    <form action={processRefund}>
                      <input type="hidden" name="refundId" value={r.id} />
                      <input type="hidden" name="status" value="rejected" />
                      <button className="rounded-lg border border-red-300 px-3 py-1 text-xs font-medium text-red-700">
                        {t("reject")}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("ledgerTitle")}</h2>
        <div className="space-y-1.5">
          {(ledgerRes.data ?? []).map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs">
              <span>
                <strong>{e.account_type}</strong> · {e.entry_type} · {e.memo ?? "—"}
              </span>
              <span className={Number(e.amount) >= 0 ? "font-bold text-green-700" : "font-bold text-red-700"}>
                {formatTND(e.amount, locale)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
