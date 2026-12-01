import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireRole } from "@/lib/session";
import { ADMIN_ROLES } from "@/lib/roles";
import AdminNav from "@/components/AdminNav";

export const metadata: Metadata = { manifest: "/manifest-admin.webmanifest" };

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireRole(locale, ADMIN_ROLES);
  const t = await getTranslations("Admin");

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="text-2xl font-extrabold">{t("title")}</h1>
        <AdminNav />
      </div>
      {children}
    </div>
  );
}
