"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";

const SEND_EVERY_MS = 10_000;
// Test position (Pizzeria Corniche area, Bizerte) — only offered in development builds.
const SIMULATED = { lat: 37.2765, lng: 9.8805 };

type Phase = "starting" | "active" | "denied" | "unsupported";

/** Sends the driver's position to the database while online/busy. The page must stay open (browser limitation). */
export default function GpsTracker({
  driverId,
  orderId,
  allowSimulation,
}: {
  driverId: string;
  orderId: string | null;
  allowSimulation: boolean;
}) {
  const t = useTranslations("Driver");
  const [phase, setPhase] = useState<Phase>("starting");
  const [simulate, setSimulate] = useState(false);
  const orderRef = useRef(orderId);
  orderRef.current = orderId;

  useEffect(() => {
    const supabase = createClient();
    let last = 0;
    let watchId: number | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let wakeLock: { release: () => Promise<void> } | null = null;

    const send = async (lat: number, lng: number, heading: number | null, speedMs: number | null) => {
      const now = Date.now();
      if (now - last < SEND_EVERY_MS) return;
      last = now;
      await supabase.from("driver_locations").insert({
        driver_id: driverId,
        order_id: orderRef.current,
        location: `SRID=4326;POINT(${lng} ${lat})`,
        heading: heading ?? null,
        speed_kmh: speedMs == null ? null : Math.round(speedMs * 3.6),
      });
    };

    // Keep the screen awake so the browser keeps reporting the position.
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request("screen").then((l) => (wakeLock = l)).catch(() => {});

    if (simulate) {
      setPhase("active");
      const tick = () => {
        const jitter = () => (Math.random() - 0.5) * 0.0004;
        last = 0;
        void send(SIMULATED.lat + jitter(), SIMULATED.lng + jitter(), null, null);
      };
      tick();
      timer = setInterval(tick, SEND_EVERY_MS);
    } else if (!("geolocation" in navigator)) {
      setPhase("unsupported");
    } else {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setPhase("active");
          void send(pos.coords.latitude, pos.coords.longitude, pos.coords.heading, pos.coords.speed);
        },
        () => setPhase("denied"),
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
      );
    }

    return () => {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      if (timer) clearInterval(timer);
      void wakeLock?.release();
    };
  }, [driverId, simulate]);

  const tone =
    phase === "active" ? "bg-green-50 text-green-800" : phase === "starting" ? "bg-stone-100 text-stone-600" : "bg-red-50 text-red-700";

  return (
    <div className="space-y-2">
      <p className={`rounded-xl px-4 py-2 text-sm font-medium ${tone}`}>
        📡 {simulate ? t("gps.simulated") : t(`gps.${phase}`)}
      </p>
      {allowSimulation && (
        <label className="flex items-center gap-2 text-xs text-stone-500">
          <input type="checkbox" checked={simulate} onChange={(e) => setSimulate(e.target.checked)} />
          {t("simulate")}
        </label>
      )}
    </div>
  );
}
