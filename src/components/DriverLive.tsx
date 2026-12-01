"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.2, 0.4, 0.6].forEach((delay) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 988;
      gain.gain.value = 0.25;
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.12);
    });
    navigator.vibrate?.([300, 100, 300]);
  } catch {
    /* audio/vibration not available */
  }
}

/** Live offers + delivery changes for this driver, with an optional alert sound. */
export default function DriverLive({
  driverId,
  labelOn,
  labelOff,
}: {
  driverId: string;
  labelOn: string;
  labelOff: string;
}) {
  const router = useRouter();
  const [sound, setSound] = useState(false);
  const soundRef = useRef(false);
  soundRef.current = sound;

  useEffect(() => {
    const supabase = createClient();
    const filter = `driver_id=eq.${driverId}`;
    const channel = supabase
      .channel(`driver-${driverId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "deliveries", filter }, () => {
        if (soundRef.current) beep();
        router.refresh();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "deliveries", filter }, () => router.refresh())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [driverId, router]);

  return (
    <button
      type="button"
      onClick={() => {
        const next = !sound;
        setSound(next);
        if (next) beep();
      }}
      className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
        sound ? "border-green-600 bg-green-50 text-green-800" : "border-stone-300 hover:bg-stone-100"
      }`}
    >
      {sound ? labelOn : labelOff}
    </button>
  );
}
