"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "@/i18n/navigation";
import { TN_PHONE_RE, normalizePhone } from "@/lib/phone";

export type DriverFormState = { error?: string; ok?: boolean } | undefined;

const uuid = z.string().uuid();

/* ───────────── Registration ───────────── */
const registerSchema = z.object({
  locale: z.enum(["ar", "fr"]),
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(TN_PHONE_RE),
  vehicleType: z.enum(["bike", "scooter", "car", "van"]),
  plate: z.string().trim().max(20).optional(),
  license: z.string().trim().max(30).optional(),
  idDocPath: z.string().min(3),
  licenseDocPath: z.string().optional(),
});

export async function registerDriver(_prev: DriverFormState, formData: FormData): Promise<DriverFormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const missingDoc = parsed.error.issues.some((i) => i.path[0] === "idDocPath");
    return { error: missingDoc ? "doc_required" : "invalid" };
  }
  const d = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "generic" };

  // Documents must live in the user's own private folder.
  for (const p of [d.idDocPath, d.licenseDocPath]) {
    if (p && !p.startsWith(`${user.id}/`)) return { error: "invalid" };
  }

  const { data: existing } = await supabase.from("drivers").select("id").eq("id", user.id).maybeSingle();
  if (existing) return { error: "exists" };

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: d.fullName, phone: normalizePhone(d.phone) })
    .eq("id", user.id);
  if (profileError) return { error: profileError.code === "23505" ? "phone_taken" : "generic" };

  const { error } = await supabase.from("drivers").insert({
    id: user.id,
    vehicle_type: d.vehicleType,
    vehicle_plate: d.plate || null,
    license_number: d.license || null,
    id_doc_path: d.idDocPath,
    license_doc_path: d.licenseDocPath || null,
  });
  if (error) return { error: "generic" };

  revalidatePath("/", "layout");
  redirect({ href: "/driver", locale: d.locale });
}

/* ───────────── Availability ───────────── */
export async function setAvailability(formData: FormData): Promise<void> {
  const parsed = z.object({ online: z.enum(["true", "false"]) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase
    .from("drivers")
    .update({ availability: parsed.data.online === "true" ? "online" : "offline" })
    .eq("id", user.id);
  revalidatePath("/", "layout");
}

/* ───────────── Offers ───────────── */
export async function respondOffer(formData: FormData): Promise<void> {
  const parsed = z
    .object({ deliveryId: uuid, accept: z.enum(["true", "false"]) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase.rpc("driver_respond", {
    _delivery_id: parsed.data.deliveryId,
    _accept: parsed.data.accept === "true",
  });
  revalidatePath("/", "layout");
}

/* ───────────── Delivery progress ───────────── */
export async function advanceDelivery(_prev: DriverFormState, formData: FormData): Promise<DriverFormState> {
  const parsed = z
    .object({ deliveryId: uuid, status: z.enum(["at_pickup", "picked_up", "delivered"]) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "generic" };

  const supabase = await createClient();
  // RLS limits this to the driver's own delivery; guard_deliveries() validates the transition.
  const { error } = await supabase
    .from("deliveries")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.deliveryId);
  if (error) return { error: error.message.includes("order_not_ready") ? "order_not_ready" : "generic" };

  revalidatePath("/", "layout");
  return { ok: true };
}
