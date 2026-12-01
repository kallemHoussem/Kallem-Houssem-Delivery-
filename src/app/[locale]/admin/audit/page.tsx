import { getTranslations, setRequestLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/format";

export default async function AdminAuditPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Admin.audit");
  const supabase = await createClient();

  const { data: logs } = await supabase
    .from("audit_logs")
    .select("id, actor_id, action, entity, entity_id, diff, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="space-y-2">
      {(logs ?? []).length === 0 ? (
        <p className="text-sm text-stone-500">{t("empty")}</p>
      ) : (
        (logs ?? []).map((l) => (
          <div key={l.id} className="rounded-xl border border-stone-200 bg-white p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-stone-900">
                {l.action} · {l.entity} ({l.entity_id ?? "—"})
              </span>
              <span className="text-stone-500">{formatDate(l.created_at, locale)}</span>
            </div>
            {l.diff && (
              <pre className="mt-1 overflow-x-auto text-[11px] text-stone-600">
                {JSON.stringify(l.diff)}
              </pre>
            )}
          </div>
        ))
      )}
    </div>
  );
}
