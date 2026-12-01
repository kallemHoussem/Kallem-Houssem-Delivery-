"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "@/i18n/navigation";
import { TN_PHONE_RE, normalizePhone } from "@/lib/phone";

/* ───────────── Cart ───────────── */
export async function setCartItem(formData: FormData): Promise<void> {
  const parsed = z
    .object({
      productId: z.string().uuid(),
      quantity: z.coerce.number().int().min(0).max(50),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase.rpc("cart_set_item", {
    _product_id: parsed.data.productId,
    _quantity: parsed.data.quantity,
  });
  revalidatePath("/", "layout");
}

/* ───────────── Checkout ───────────── */
export type CheckoutState = { error?: string } | undefined;

const KNOWN_ERRORS = [
  "outside_delivery_zone",
  "below_minimum",
  "store_closed",
  "product_unavailable",
  "out_of_stock",
  "cart_empty",
  "online_payments_disabled",
  "account_blocked",
  "missing_fields",
];

const checkoutSchema = z.object({
  locale: z.enum(["ar", "fr"]),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(TN_PHONE_RE),
  address: z.string().trim().min(5).max(200),
  details: z.string().trim().max(200).optional(),
  note: z.string().trim().max(300).optional(),
  lat: z.string().min(1),
  lng: z.string().min(1),
  payment: z.enum(["cod", "online"]),
  key: z.string().uuid(),
});

export async function placeCheckout(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const parsed = checkoutSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };
  const lat = Number(parsed.data.lat);
  const lng = Number(parsed.data.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { error: "location_required" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("place_checkout", {
    _customer_name: parsed.data.name,
    _customer_phone: normalizePhone(parsed.data.phone),
    _address_line: parsed.data.address,
    _address_details: parsed.data.details ?? null,
    _lat: lat,
    _lng: lng,
    _payment_method: parsed.data.payment,
    _note: parsed.data.note ?? null,
    _idempotency_key: parsed.data.key,
  });

  if (error) {
    return { error: KNOWN_ERRORS.includes(error.message) ? error.message : "generic" };
  }

  revalidatePath("/", "layout");
  redirect({ href: "/orders?placed=1", locale: parsed.data.locale });
}

/* ───────────── Orders ───────────── */
export async function cancelOrder(formData: FormData): Promise<void> {
  const parsed = z.object({ orderId: z.string().uuid() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.rpc("cancel_order", { _order_id: parsed.data.orderId, _reason: null });
  revalidatePath("/", "layout");
}

export type ReviewState = { ok?: true; error?: true } | undefined;

export async function submitReview(_prev: ReviewState, formData: FormData): Promise<ReviewState> {
  const parsed = z
    .object({
      orderId: z.string().uuid(),
      rating: z.coerce.number().int().min(1).max(5),
      comment: z.string().trim().max(500).optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: true };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: true };

  const { data: order } = await supabase
    .from("orders")
    .select("store_id, status")
    .eq("id", parsed.data.orderId)
    .maybeSingle();
  if (!order || order.status !== "delivered") return { error: true };

  const { error } = await supabase.from("reviews").insert({
    order_id: parsed.data.orderId,
    customer_id: user.id,
    store_id: order.store_id,
    store_rating: parsed.data.rating,
    comment: parsed.data.comment || null,
  });
  if (error) return { error: true };

  revalidatePath("/", "layout");
  return { ok: true };
}

/* ───────────── Parcels / Courier ───────────── */
export type ParcelState = { ok?: boolean; error?: string } | undefined;

const parcelSchema = z.object({
  pickupAddress: z.string().trim().min(4).max(200),
  pickupLat: z.coerce.number().min(-90).max(90),
  pickupLng: z.coerce.number().min(-180).max(180),
  dropoffAddress: z.string().trim().min(4).max(200),
  dropoffLat: z.coerce.number().min(-90).max(90),
  dropoffLng: z.coerce.number().min(-180).max(180),
  recipientName: z.string().trim().min(2).max(80),
  recipientPhone: z.string().trim().regex(TN_PHONE_RE),
  packageSize: z.enum(["small", "medium", "large"]),
  description: z.string().trim().max(300).optional(),
});

export async function createParcel(_prev: ParcelState, formData: FormData): Promise<ParcelState> {
  const parsed = parcelSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };

  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_parcel", {
    _pickup_address: d.pickupAddress,
    _pickup_lat: d.pickupLat,
    _pickup_lng: d.pickupLng,
    _dropoff_address: d.dropoffAddress,
    _dropoff_lat: d.dropoffLat,
    _dropoff_lng: d.dropoffLng,
    _recipient_name: d.recipientName,
    _recipient_phone: normalizePhone(d.recipientPhone),
    _package_size: d.packageSize,
    _description: d.description || null,
  });
  if (error) return { error: "generic" };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function cancelParcel(formData: FormData): Promise<void> {
  const parsed = z.object({ parcelId: z.string().uuid() }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.rpc("cancel_parcel", { _parcel_id: parsed.data.parcelId });
  revalidatePath("/", "layout");
}
