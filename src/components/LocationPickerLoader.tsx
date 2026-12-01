"use client";

import dynamic from "next/dynamic";

// Leaflet touches `window` on import, so it must never render on the server.
const LocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => <div className="h-72 w-full animate-pulse rounded-xl bg-stone-200" />,
});

export default LocationPicker;
