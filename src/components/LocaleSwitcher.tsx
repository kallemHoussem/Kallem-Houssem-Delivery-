"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";

export default function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const target = locale === "fr" ? "ar" : "fr";

  return (
    <button
      type="button"
      onClick={() => router.replace(pathname, { locale: target })}
      className="rounded-full border border-stone-300 px-3 py-1 text-sm font-medium hover:bg-stone-100"
      aria-label="Change language"
    >
      {target === "ar" ? "العربية" : "Français"}
    </button>
  );
}
