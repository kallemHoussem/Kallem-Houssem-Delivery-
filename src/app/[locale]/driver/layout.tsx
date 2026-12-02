import type { Metadata } from "next";
import { requireRole } from "@/lib/session";
import { DRIVER_ROLES } from "@/lib/roles";

export const metadata: Metadata = { manifest: "/manifest-driver.webmanifest" };

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireRole(locale, DRIVER_ROLES);
  return <>{children}</>;
}
