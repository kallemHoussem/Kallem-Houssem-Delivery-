export const STORE_TYPES = [
  { key: "restaurant", icon: "🍔" },
  { key: "grocery", icon: "🛒" },
  { key: "pharmacy", icon: "💊" },
  { key: "retail", icon: "🛍️" },
] as const;

export const STORE_TYPE_KEYS: string[] = STORE_TYPES.map((t) => t.key);

export function storeIcon(type: string) {
  return STORE_TYPES.find((t) => t.key === type)?.icon ?? "🏪";
}
