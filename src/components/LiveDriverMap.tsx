"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { createClient } from "@/lib/supabase/client";

type DriverPos = { lat: number; lng: number; updated_at: string };

export default function LiveDriverMap({
  orderId,
  waitingLabel,
}: {
  orderId: string;
  waitingLabel: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [hasPos, setHasPos] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    const ensureMap = (lat: number, lng: number) => {
      if (!container.current) return;
      if (!mapRef.current) {
        const map = L.map(container.current).setView([lat, lng], 15);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "© OpenStreetMap contributors",
        }).addTo(map);
        const icon = L.divIcon({
          html: '<div style="font-size:28px;line-height:28px">🛵</div>',
          className: "",
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        markerRef.current = L.marker([lat, lng], { icon }).addTo(map);
        mapRef.current = map;
      } else {
        markerRef.current?.setLatLng([lat, lng]);
        mapRef.current.panTo([lat, lng]);
      }
    };

    const poll = async () => {
      const { data } = await supabase.rpc("order_driver_location", { _order_id: orderId });
      if (cancelled || !data) return;
      const pos = data as DriverPos;
      if (Number.isFinite(pos.lat) && Number.isFinite(pos.lng)) {
        setHasPos(true);
        ensureMap(pos.lat, pos.lng);
      }
    };

    poll();
    const id = setInterval(poll, 10_000);
    return () => {
      cancelled = true;
      clearInterval(id);
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [orderId]);

  return (
    <div className="space-y-2">
      {!hasPos && <p className="text-xs text-stone-500">{waitingLabel}</p>}
      <div
        ref={container}
        className={`relative z-0 w-full overflow-hidden rounded-xl border border-stone-200 ${hasPos ? "h-56" : "hidden"}`}
      />
    </div>
  );
}
