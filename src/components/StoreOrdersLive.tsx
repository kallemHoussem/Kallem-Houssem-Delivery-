"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.25, 0.5].forEach((delay) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.value = 0.2;
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.15);
    });
  } catch {
    /* audio not available */
  }
}

/** Live updates for the store's orders + optional sound on every new order. */
export default function StoreOrdersLive({
  storeId,
  labelOn,
  labelOff,
}: {
  storeId: string;
  labelOn: string;
  labelOff: string;
}) {
  const router = useRouter();
  const [sound, setSound] = useState(false);
  const soundRef = useRef(false);
  soundRef.current = sound;

  useEffect(() => {
    const supabase = createClient();
    const filter = `store_id=eq.${storeId}`;
    const channel = supabase
      .channel(`store-orders-${storeId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders", filter }, () => {
        if (soundRef.current) beep();
        router.refresh();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter }, () => router.refresh())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [storeId, router]);

  return (
    <button
      type="button"
      onClick={() => {
        const next = !sound;
        setSound(next);
        if (next) beep(); // the click also unlocks audio in the browser
      }}
      className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
        sound ? "border-green-600 bg-green-50 text-green-800" : "border-stone-300 hover:bg-stone-100"
      }`}
    >
      {sound ? labelOn : labelOff}
    </button>
  );
}
