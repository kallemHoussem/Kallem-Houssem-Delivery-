"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

const ITEMS = ["orders", "products", "settings", "reports"] as const;

export default function MerchantNav({ storeId }: { storeId: string }) {
  const t = useTranslations("Merchant");
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-stone-200">
      {ITEMS.map((item) => {
        const href = `/merchant/stores/${storeId}/${item}`;
        const active = pathname.startsWith(href);
        return (
          <Link
            key={item}
            href={href}
            className={`whitespace-nowrap border-b-2 px-4 py-2 text-sm font-semibold ${
              active ? "border-orange-600 text-orange-700" : "border-transparent text-stone-500 hover:text-stone-800"
            }`}
          >
            {t(`nav.${item}`)}
          </Link>
        );
      })}
    </nav>
  );
}
