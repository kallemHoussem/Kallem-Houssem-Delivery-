"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "@/i18n/navigation";
import { TN_PHONE_RE, normalizePhone } from "@/lib/phone";

export type FormState = { error?: string; ok?: boolean } | undefined;

const locale = z.enum(["ar", "fr"]);
const uuid = z.string().uuid();
const money = (max: number) =>
  z
    .string()
    .trim()
    .transform((s) => Number(s.replace(",", ".")))
    .pipe(z.number().min(0).max(max));
const flag = (v: FormDataEntryValue | null) => v === "on" || v === "true";
const blank = (s?: string) => (s && s.trim() !== "" ? s.trim() : null);

/* ───────────── Merchant application ───────────── */
const applySchema = z.object({
  businessName: z.string().trim().min(2).max(80),
  taxId: z.string().trim().max(30).optional(),
  phone: z.string().trim().regex(TN_PHONE_RE),
});

export async function applyMerchant(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = applySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "generic" };

  const { data: existing } = await supabase
    .from("merchants")
    .select("id")
    .eq("owner_id", user.id)
    .limit(1)
    .maybeSingle();
  if (existing) return { error: "exists" };

  const { error } = await supabase.from("merchants").insert({
    owner_id: user.id,
    business_name: parsed.data.businessName,
    tax_id: blank(parsed.data.taxId),
    phone: normalizePhone(parsed.data.phone),
  });
  if (error) return { error: "generic" };
  revalidatePath("/", "layout");
  return { ok: true };
}

/* ───────────── Store create / update ───────────── */
const storeSchema = z.object({
  locale,
  storeId: z.string().optional(),
  type: z.enum(["restaurant", "grocery", "pharmacy", "retail"]).optional(),
  nameFr: z.string().trim().min(2).max(80),
  nameAr: z.string().trim().min(2).max(80),
  descFr: z.string().trim().max(300).optional(),
  descAr: z.string().trim().max(300).optional(),
  address: z.string().trim().min(5).max(200),
  lat: z.string().min(1),
  lng: z.string().min(1),
  phone: z.string().trim().regex(TN_PHONE_RE).optional().or(z.literal("")),
  deliveryMode: z.enum(["platform", "store"]),
  storeFee: z.string().optional(),
  minOrder: money(10000),
  prep: z.coerce.number().int().min(1).max(240),
  logoUrl: z.string().optional(),
});

function slugify(s: string) {
  const base = s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "store"}-${Math.random().toString(36).slice(2, 7)}`;
}

function storeFields(d: z.infer<typeof storeSchema>) {
  const lat = Number(d.lat);
  const lng = Number(d.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const fee = d.deliveryMode === "store" ? Number((d.storeFee ?? "0").replace(",", ".")) : null;
  if (fee !== null && (!Number.isFinite(fee) || fee < 0 || fee > 1000)) return null;
  return {
    name_fr: d.nameFr,
    name_ar: d.nameAr,
    description_fr: blank(d.descFr),
    description_ar: blank(d.descAr),
    address_line: d.address,
    location: `SRID=4326;POINT(${lng} ${lat})`,
    phone: d.phone ? normalizePhone(d.phone) : null,
    delivery_mode: d.deliveryMode,
    store_delivery_fee: fee,
    min_order_amount: d.minOrder,
    prep_time_min: d.prep,
    ...(d.logoUrl ? { logo_url: d.logoUrl } : {}),
  };
}

export async function createStore(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = storeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success || !parsed.data.type) return { error: "invalid" };
  const fields = storeFields(parsed.data);
  if (!fields) return { error: "invalid" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "generic" };

  const { data: merchant } = await supabase
    .from("merchants")
    .select("id")
    .eq("owner_id", user.id)
    .eq("status", "approved")
    .limit(1)
    .maybeSingle();
  if (!merchant) return { error: "not_approved" };

  const { data, error } = await supabase
    .from("stores")
    .insert({
      ...fields,
      merchant_id: merchant.id,
      type: parsed.data.type,
      slug: slugify(parsed.data.nameFr),
    })
    .select("id")
    .single();
  if (error || !data) return { error: "generic" };

  revalidatePath("/", "layout");
  redirect({ href: `/merchant/stores/${data.id}/products`, locale: parsed.data.locale });
}

export async function updateStore(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = storeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success || !parsed.data.storeId || !uuid.safeParse(parsed.data.storeId).success) {
    return { error: "invalid" };
  }
  const fields = storeFields(parsed.data);
  if (!fields) return { error: "invalid" };

  const supabase = await createClient();
  const { error } = await supabase.from("stores").update(fields).eq("id", parsed.data.storeId);
  if (error) return { error: "generic" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleStoreOpen(formData: FormData): Promise<void> {
  const parsed = z
    .object({ storeId: uuid, open: z.enum(["true", "false"]) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.from("stores").update({ is_open: parsed.data.open === "true" }).eq("id", parsed.data.storeId);
  revalidatePath("/", "layout");
}

/* ───────────── Opening hours (one slot per day) ───────────── */
export async function saveHours(formData: FormData): Promise<void> {
  const storeId = uuid.safeParse(formData.get("storeId"));
  if (!storeId.success) return;
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;

  const rows: { store_id: string; day_of_week: number; opens_at: string; closes_at: string }[] = [];
  for (let d = 0; d < 7; d++) {
    if (!flag(formData.get(`open_${d}`))) continue;
    const from = String(formData.get(`from_${d}`) ?? "");
    const to = String(formData.get(`to_${d}`) ?? "");
    if (time.test(from) && time.test(to)) {
      rows.push({ store_id: storeId.data, day_of_week: d, opens_at: from, closes_at: to });
    }
  }
  const supabase = await createClient();
  await supabase.from("store_hours").delete().eq("store_id", storeId.data);
  if (rows.length) await supabase.from("store_hours").insert(rows);
  revalidatePath("/", "layout");
}

/* ───────────── Categories ───────────── */
export async function addCategory(formData: FormData): Promise<void> {
  const parsed = z
    .object({ storeId: uuid, nameFr: z.string().trim().min(1).max(60), nameAr: z.string().trim().min(1).max(60) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase
    .from("categories")
    .insert({ store_id: parsed.data.storeId, name_fr: parsed.data.nameFr, name_ar: parsed.data.nameAr });
  revalidatePath("/", "layout");
}

export async function deleteCategory(formData: FormData): Promise<void> {
  const parsed = z.object({ categoryId: uuid }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.from("categories").delete().eq("id", parsed.data.categoryId);
  revalidatePath("/", "layout");
}

/* ───────────── Products ───────────── */
const productSchema = z.object({
  locale,
  storeId: uuid,
  productId: z.string().optional(),
  categoryId: z.string().optional(),
  nameFr: z.string().trim().min(2).max(100),
  nameAr: z.string().trim().min(2).max(100),
  descFr: z.string().trim().max(300).optional(),
  descAr: z.string().trim().max(300).optional(),
  price: money(100000),
  stockQty: z.coerce.number().int().min(0).max(100000).optional(),
  imageUrl: z.string().optional(),
});

export async function saveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = productSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };
  const d = parsed.data;
  const trackStock = flag(formData.get("trackStock"));
  const editing = d.productId && uuid.safeParse(d.productId).success ? d.productId : null;

  const row = {
    category_id: d.categoryId && uuid.safeParse(d.categoryId).success ? d.categoryId : null,
    name_fr: d.nameFr,
    name_ar: d.nameAr,
    description_fr: blank(d.descFr),
    description_ar: blank(d.descAr),
    price: Math.round(d.price * 1000) / 1000,
    image_url: blank(d.imageUrl),
    is_available: flag(formData.get("available")),
    requires_prescription: flag(formData.get("requiresPrescription")),
    track_stock: trackStock,
  };

  const supabase = await createClient();
  if (editing) {
    // Stock quantity is changed only through adjustStock so every change is logged.
    const { error } = await supabase.from("products").update(row).eq("id", editing).eq("store_id", d.storeId);
    if (error) return { error: "generic" };
  } else {
    const qty = trackStock ? (d.stockQty ?? 0) : 0;
    const { data, error } = await supabase
      .from("products")
      .insert({ ...row, store_id: d.storeId, stock_qty: qty })
      .select("id")
      .single();
    if (error || !data) return { error: "generic" };
    if (qty > 0) {
      await supabase.from("inventory_movements").insert({ product_id: data.id, delta: qty, reason: "restock" });
    }
  }
  revalidatePath("/", "layout");
  redirect({ href: `/merchant/stores/${d.storeId}/products`, locale: d.locale });
}

export async function toggleProduct(formData: FormData): Promise<void> {
  const parsed = z
    .object({ productId: uuid, available: z.enum(["true", "false"]) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.from("products").update({ is_available: parsed.data.available === "true" }).eq("id", parsed.data.productId);
  revalidatePath("/", "layout");
}

export async function deleteProduct(formData: FormData): Promise<void> {
  const parsed = z.object({ productId: uuid }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.from("products").delete().eq("id", parsed.data.productId);
  revalidatePath("/", "layout");
}

export async function adjustStock(formData: FormData): Promise<void> {
  const parsed = z
    .object({ productId: uuid, delta: z.coerce.number().int().min(-10000).max(10000) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success || parsed.data.delta === 0) return;
  const supabase = await createClient();
  await supabase.rpc("adjust_stock", {
    _product_id: parsed.data.productId,
    _delta: parsed.data.delta,
    _reason: parsed.data.delta > 0 ? "restock" : "adjustment",
  });
  revalidatePath("/", "layout");
}

/* ───────────── Orders ───────────── */
export async function setOrderStatus(formData: FormData): Promise<void> {
  const parsed = z
    .object({
      orderId: uuid,
      status: z.enum(["accepted", "rejected", "preparing", "ready", "picked_up", "delivered", "cancelled"]),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.rpc("store_set_order_status", {
    _order_id: parsed.data.orderId,
    _status: parsed.data.status,
    _reason: null,
  });
  revalidatePath("/", "layout");
}
