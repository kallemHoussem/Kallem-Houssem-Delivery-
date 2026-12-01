"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export type AdminFormState = { ok?: boolean; error?: string } | undefined;

const uuid = z.string().uuid();

export async function setApproval(formData: FormData): Promise<void> {
  const parsed = z
    .object({
      entity: z.enum(["merchant", "store", "product", "driver"]),
      id: uuid,
      status: z.enum(["approved", "rejected", "suspended"]),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase.rpc("admin_set_approval", {
    _entity: parsed.data.entity,
    _id: parsed.data.id,
    _status: parsed.data.status,
    _reason: null,
  });
  revalidatePath("/", "layout");
}

export async function setUserBlocked(formData: FormData): Promise<void> {
  const parsed = z
    .object({ userId: uuid, blocked: z.enum(["true", "false"]) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase.rpc("admin_set_user_blocked", {
    _user_id: parsed.data.userId,
    _blocked: parsed.data.blocked === "true",
  });
  revalidatePath("/", "layout");
}

export async function setUserRole(formData: FormData): Promise<void> {
  const parsed = z
    .object({
      userId: uuid,
      role: z.enum(["customer", "merchant_owner", "merchant_staff", "driver", "admin", "super_admin"]),
      grant: z.enum(["true", "false"]),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase.rpc("admin_set_user_role", {
    _user_id: parsed.data.userId,
    _role: parsed.data.role,
    _grant: parsed.data.grant === "true",
  });
  revalidatePath("/", "layout");
}

export async function saveCommissionRule(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const parsed = z
    .object({
      id: z.string().optional(),
      storeType: z.enum(["", "restaurant", "grocery", "pharmacy", "retail"]),
      rate: z.coerce.number().min(0).max(50),
      isActive: z.string().optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };

  const id = parsed.data.id && uuid.safeParse(parsed.data.id).success ? parsed.data.id : null;
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_upsert_commission_rule", {
    _id: id,
    _store_type: parsed.data.storeType || null,
    _rate: parsed.data.rate,
    _is_active: parsed.data.isActive === "on" || parsed.data.isActive === "true",
  });
  if (error) return { error: "generic" };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setStoreCommission(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const parsed = z
    .object({
      storeId: uuid,
      rate: z.string().trim(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };

  const rateVal = parsed.data.rate === "" ? null : Number(parsed.data.rate.replace(",", "."));
  if (rateVal !== null && (!Number.isFinite(rateVal) || rateVal < 0 || rateVal > 50)) {
    return { error: "invalid" };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_store_commission", {
    _store_id: parsed.data.storeId,
    _rate: rateVal,
  });
  if (error) return { error: "generic" };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateZone(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const parsed = z
    .object({
      id: uuid,
      baseFee: z.coerce.number().min(0).max(100),
      includedKm: z.coerce.number().min(0).max(50),
      perKmFee: z.coerce.number().min(0).max(50),
      surge: z.coerce.number().min(0.5).max(5),
      minOrder: z.coerce.number().min(0).max(1000),
      freeThreshold: z.string().trim().optional(),
      isActive: z.string().optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };

  const freeRaw = parsed.data.freeThreshold;
  const freeVal = freeRaw && freeRaw !== "" ? Number(freeRaw.replace(",", ".")) : null;
  if (freeVal !== null && (!Number.isFinite(freeVal) || freeVal < 0)) return { error: "invalid" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_zone", {
    _id: parsed.data.id,
    _base_fee: parsed.data.baseFee,
    _included_km: parsed.data.includedKm,
    _per_km_fee: parsed.data.perKmFee,
    _surge_multiplier: parsed.data.surge,
    _min_order_amount: parsed.data.minOrder,
    _free_delivery_threshold: freeVal,
    _is_active: parsed.data.isActive === "on" || parsed.data.isActive === "true",
  });
  if (error) return { error: "generic" };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateSetting(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const parsed = z
    .object({
      key: z.string().min(1),
      type: z.enum(["number", "boolean", "string"]),
      value: z.string().optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };

  let jsonVal: unknown;
  if (parsed.data.type === "boolean") {
    jsonVal = parsed.data.value === "on" || parsed.data.value === "true";
  } else if (parsed.data.type === "number") {
    const n = Number((parsed.data.value ?? "").replace(",", "."));
    if (!Number.isFinite(n) || n < 0) return { error: "invalid" };
    jsonVal = n;
  } else {
    jsonVal = (parsed.data.value ?? "").trim();
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_setting", {
    _key: parsed.data.key,
    _value: jsonVal,
  });
  if (error) return { error: "generic" };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function generateSettlement(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  const parsed = z
    .object({
      payeeType: z.enum(["merchant", "driver"]),
      payeeId: uuid,
      periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "invalid" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_generate_settlement", {
    _payee_type: parsed.data.payeeType,
    _payee_id: parsed.data.payeeId,
    _period_start: parsed.data.periodStart,
    _period_end: parsed.data.periodEnd,
  });
  if (error) return { error: error.message.includes("no_unsettled") ? "no_entries" : "generic" };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function advanceSettlement(formData: FormData): Promise<void> {
  const parsed = z
    .object({
      id: uuid,
      status: z.enum(["approved", "paid"]),
      reference: z.string().trim().max(100).optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase.rpc("admin_advance_settlement", {
    _id: parsed.data.id,
    _status: parsed.data.status,
    _reference: parsed.data.reference || null,
  });
  revalidatePath("/", "layout");
}

export async function processRefund(formData: FormData): Promise<void> {
  const parsed = z
    .object({
      refundId: uuid,
      status: z.enum(["approved", "rejected", "processed"]),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase.rpc("admin_process_refund", {
    _refund_id: parsed.data.refundId,
    _status: parsed.data.status,
  });
  revalidatePath("/", "layout");
}

export async function assignDriver(formData: FormData): Promise<void> {
  const parsed = z
    .object({
      orderId: uuid,
      driverId: uuid,
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase.rpc("admin_assign_driver", {
    _order_id: parsed.data.orderId,
    _driver_id: parsed.data.driverId,
  });
  revalidatePath("/", "layout");
}

export async function redispatchOrder(formData: FormData): Promise<void> {
  const parsed = z.object({ orderId: uuid }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;

  const supabase = await createClient();
  await supabase.rpc("admin_redispatch_order", { _order_id: parsed.data.orderId });
  revalidatePath("/", "layout");
}
