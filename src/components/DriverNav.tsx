"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export default function DriverNav() {
  const t = useTranslations("Driver");
  const pathname = usePathname();
  const items = [
    { href: "/driver", key: "home", active: pathname === "/driver" },
    { href: "/driver/earnings", key: "earnings", active: pathname.startsWith("/driver/earnings") },
  ];
  return (
    <nav className="flex gap-1 border-b border-stone-200">
      {items.map((i) => (
        <Link
          key={i.key}
          href={i.href}
          className={`border-b-2 px-4 py-2 text-sm font-semibold ${
            i.active ? "border-orange-600 text-orange-700" : "border-transparent text-stone-500"
          }`}
        >
          {t(`nav.${i.key}`)}
        </Link>
      ))}
    </nav>
  );
}
