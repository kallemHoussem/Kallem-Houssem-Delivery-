/** Pick the localized column (name_fr / name_ar ...) with a fallback to the other language. */
export function tr(row: object, field: string, locale: string): string {
  const r = row as Record<string, unknown>;
  const other = locale === "ar" ? "fr" : "ar";
  return String(r[`${field}_${locale}`] ?? r[`${field}_${other}`] ?? "");
}
