import { redirect } from "@/i18n/navigation";

export default async function StoreIndex({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  redirect({ href: `/merchant/stores/${id}/orders`, locale });
}
