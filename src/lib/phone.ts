export const TN_PHONE_RE = /^(\+216)?\s?\d{2}\s?\d{3}\s?\d{3}$/;

export function normalizePhone(raw: string): string {
  const compact = raw.replace(/\s/g, "");
  return compact.startsWith("+216") ? compact : `+216${compact}`;
}
