import type { Metadata } from "next";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { manifest: "/manifest-merchant.webmanifest" };

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  await requireUser(locale);
  return <>{children}</>;
}
