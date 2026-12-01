const tag = (locale: string) => (locale === "ar" ? "ar-TN-u-nu-latn" : "fr-TN");

export function formatTND(amount: number | string, locale: string) {
  return new Intl.NumberFormat(tag(locale), {
    style: "currency",
    currency: "TND",
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(Number(amount));
}

export function formatDate(value: string, locale: string) {
  return new Date(value).toLocaleString(tag(locale), { dateStyle: "medium", timeStyle: "short" });
}
