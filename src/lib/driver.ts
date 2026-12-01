import { createClient } from "@/lib/supabase/server";

export type DriverRow = {
  id: string;
  status: "pending" | "approved" | "rejected" | "suspended";
  availability: "offline" | "online" | "busy";
  vehicle_type: "bike" | "scooter" | "car" | "van";
  vehicle_plate: string | null;
};

export type Offer = {
  delivery_id: string;
  expires_at: string;
  driver_fee: number;
  trip_km: number | null;
  pickup_km: number | null;
  store_name_fr: string;
  store_name_ar: string;
  store_address: string;
  cash_total: number;
};

export type ActiveDelivery = {
  delivery_id: string;
  status: "accepted" | "at_pickup" | "picked_up";
  order_id: string;
  order_number: number;
  order_status: string;
  driver_fee: number;
  cash_total: number;
  store_name_fr: string;
  store_name_ar: string;
  store_phone: string | null;
  store_address: string;
  store_lat: number;
  store_lng: number;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  customer_note: string | null;
  customer_lat: number;
  customer_lng: number;
};

export async function getDriver(userId: string): Promise<DriverRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("drivers")
    .select("id, status, availability, vehicle_type, vehicle_plate")
    .eq("id", userId)
    .maybeSingle();
  return (data as DriverRow | null) ?? null;
}
