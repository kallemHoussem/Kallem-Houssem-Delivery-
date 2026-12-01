"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const BIZERTE: [number, number] = [37.2744, 9.8739];

export default function LocationPicker({
  onChange,
  locateLabel,
  initial,
}: {
  onChange: (lat: number, lng: number) => void;
  locateLabel: string;
  initial?: { lat: number; lng: number } | null;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const placeRef = useRef<((lat: number, lng: number, pan?: boolean) => void) | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const initialRef = useRef(initial);

  useEffect(() => {
    if (!container.current || mapRef.current) return;
    const map = L.map(container.current).setView(BIZERTE, 13);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }).addTo(map);

    const icon = L.divIcon({
      html: '<div style="font-size:32px;line-height:32px">📍</div>',
      className: "",
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    });
    let marker: L.Marker | null = null;

    const place = (lat: number, lng: number, pan = false) => {
      if (marker) {
        marker.setLatLng([lat, lng]);
      } else {
        marker = L.marker([lat, lng], { icon, draggable: true })
          .on("dragend", (e) => {
            const p = (e.target as L.Marker).getLatLng();
            onChangeRef.current(p.lat, p.lng);
          })
          .addTo(map);
      }
      if (pan) map.setView([lat, lng], 17);
      onChangeRef.current(lat, lng);
    };

    map.on("click", (e) => place(e.latlng.lat, e.latlng.lng));
    mapRef.current = map;
    placeRef.current = place;
    if (initialRef.current) place(initialRef.current.lat, initialRef.current.lng, true);

    return () => {
      map.remove();
      mapRef.current = null;
      placeRef.current = null;
    };
  }, []);

  return (
    <div className="space-y-2">
      <div ref={container} className="relative z-0 h-72 w-full overflow-hidden rounded-xl border border-stone-300" />
      <button
        type="button"
        onClick={() =>
          navigator.geolocation?.getCurrentPosition((pos) =>
            placeRef.current?.(pos.coords.latitude, pos.coords.longitude, true),
          )
        }
        className="rounded-full border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100"
      >
        📍 {locateLabel}
      </button>
    </div>
  );
}
