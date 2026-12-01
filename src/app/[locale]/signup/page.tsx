import { setRequestLocale } from "next-intl/server";
import AuthForm from "@/components/AuthForm";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  const { next } = await searchParams;
  setRequestLocale(locale);
  return <AuthForm mode="signup" locale={locale} next={next} />;
}
