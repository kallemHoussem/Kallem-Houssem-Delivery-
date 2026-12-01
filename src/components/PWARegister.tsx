"use client";

import { useEffect } from "react";

export default function PWARegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;

    let cancelled = false;

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((result) => {
        if (cancelled) return;
        void result.update().catch(() => undefined);
      })
      .catch((error: unknown) => {
        console.error("PWA service worker registration failed:", error);
      });

    const refreshOnControllerChange = () => {
      if (!cancelled && navigator.serviceWorker.controller) window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", refreshOnControllerChange);

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener("controllerchange", refreshOnControllerChange);
    };
  }, []);

  return null;
}
