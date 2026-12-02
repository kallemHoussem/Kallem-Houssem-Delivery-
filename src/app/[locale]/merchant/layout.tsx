import type { Metadata } from "next";
import { requireRole } from "@/lib/session";
import { MERCHANT_ROLES } from "@/lib/roles";

export const metadata: Metadata = { manifest: "/manifest-merchant.webmanifest" };

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireRole(locale, MERCHANT_ROLES);
  return <>{children}</>;
}
