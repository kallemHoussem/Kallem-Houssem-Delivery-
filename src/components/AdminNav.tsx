"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";

export default function AdminNav() {
  const t = useTranslations("Admin.nav");
  const pathname = usePathname();
  const items = [
    { href: "/admin", key: "overview", active: pathname === "/admin" },
    { href: "/admin/approvals", key: "approvals", active: pathname.startsWith("/admin/approvals") },
    { href: "/admin/orders", key: "orders", active: pathname.startsWith("/admin/orders") },
    { href: "/admin/finance", key: "finance", active: pathname.startsWith("/admin/finance") },
    { href: "/admin/users", key: "users", active: pathname.startsWith("/admin/users") },
    { href: "/admin/settings", key: "settings", active: pathname.startsWith("/admin/settings") },
    { href: "/admin/audit", key: "audit", active: pathname.startsWith("/admin/audit") },
  ];

  return (
    <nav className="flex flex-wrap gap-1 border-b border-stone-200">
      {items.map((i) => (
        <Link
          key={i.key}
          href={i.href}
          className={`border-b-2 px-4 py-2 text-sm font-semibold ${
            i.active ? "border-orange-600 text-orange-700" : "border-transparent text-stone-500 hover:text-stone-800"
          }`}
        >
          {t(i.key)}
        </Link>
      ))}
    </nav>
  );
}
