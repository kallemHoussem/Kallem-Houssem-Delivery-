import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";

export type MerchantRow = {
  id: string;
  business_name: string;
  status: "pending" | "approved" | "rejected" | "suspended";
  phone: string;
  tax_id: string | null;
};

export type MyStore = {
  id: string;
  type: string;
  name_ar: string;
  name_fr: string;
  status: string;
  is_open: boolean;
  logo_url: string | null;
};

export async function getMerchant(userId: string): Promise<MerchantRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("merchants")
    .select("id, business_name, status, phone, tax_id")
    .eq("owner_id", userId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  return (data as MerchantRow | null) ?? null;
}

/** Stores the user owns (via their merchant) or works at (store_staff). Never public stores of others. */
export async function listMyStores(userId: string, merchantId?: string): Promise<MyStore[]> {
  const supabase = await createClient();
  const cols = "id, type, name_ar, name_fr, status, is_open, logo_url";
  const found = new Map<string, MyStore>();

  if (merchantId) {
    const { data } = await supabase.from("stores").select(cols).eq("merchant_id", merchantId);
    for (const s of (data ?? []) as MyStore[]) found.set(s.id, s);
  }
  const { data: staff } = await supabase.from("store_staff").select("store_id").eq("user_id", userId);
  const ids = (staff ?? []).map((r: { store_id: string }) => r.store_id);
  if (ids.length) {
    const { data } = await supabase.from("stores").select(cols).in("id", ids);
    for (const s of (data ?? []) as MyStore[]) found.set(s.id, s);
  }
  return [...found.values()];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Page guard: the user must be owner/staff of this store (RLS enforces the same on every query). */
export async function requireStore(locale: string, storeId: string) {
  const { user } = await requireUser(locale);
  if (!UUID.test(storeId)) notFound();
  const supabase = await createClient();
  const { data: member } = await supabase.rpc("is_store_member", { _store_id: storeId });
  if (!member) notFound();
  const { data: store } = await supabase.from("stores").select("*").eq("id", storeId).single();
  if (!store) notFound();
  return { user: user!, store };
}
