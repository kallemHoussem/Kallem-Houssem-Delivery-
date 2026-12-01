"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

function urlBase64ToUint8Array(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + pad).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

type PushOptInProps = {
  userId: string;
  label: string;
  disableLabel: string;
  errorLabel: string;
};

export default function PushOptIn({ userId, label, disableLabel, errorLabel }: PushOptInProps) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const consentKey = `kallem-notifications-${userId}`;

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let cancelled = false;
    if ("Notification" in window && Notification.permission === "granted" &&
        localStorage.getItem(consentKey) === "true") {
      setDone(true);
    }
    if (!("PushManager" in window)) {
      return () => {
        cancelled = true;
      };
    }
    void navigator.serviceWorker.getRegistration("/").then(async (registration) => {
      const subscription = await registration?.pushManager.getSubscription();
      if (!cancelled && subscription) {
        localStorage.setItem(consentKey, "true");
        setDone(true);
      }
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [consentKey]);

  // Realtime displays database notifications while the PWA is open.
  // With VAPID configured, the same consent also stores a Web Push subscription
  // for a separately configured server-side sender.
  useEffect(() => {
    if (!done || Notification.permission !== "granted") return;
    const supabase = createClient();
    const channel = supabase
      .channel(`user-notifications-${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (event) => {
          const row = event.new as {
            title_ar?: string;
            title_fr?: string;
            body_ar?: string;
            body_fr?: string;
            data?: { url?: string };
          };
          const arabic = document.documentElement.lang === "ar";
          const title = (arabic ? row.title_ar : row.title_fr) || "Kallem Houssem Delivery";
          const body = (arabic ? row.body_ar : row.body_fr) || "";
          void navigator.serviceWorker.ready.then((registration) =>
            registration.showNotification(title, {
              body,
              icon: "/icons/icon-192.png",
              badge: "/icons/icon-192.png",
              data: { url: row.data?.url || (arabic ? "/ar/orders" : "/fr/orders") },
            }),
          ).catch(() => undefined);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [done, userId]);

  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("Notification" in window)) {
    return null;
  }

  const toggle = async () => {
    setBusy(true);
    setError(false);
    try {
      const registration =
        (await navigator.serviceWorker.getRegistration("/")) ??
        (await navigator.serviceWorker.register("/sw.js", { scope: "/" }));
      const existing =
        "PushManager" in window ? await registration.pushManager.getSubscription() : null;

      if (done || existing) {
        if (existing) {
          const response = await fetch("/api/push/unsubscribe", {
            method: "DELETE",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ endpoint: existing.endpoint }),
          });
          if (!response.ok) throw new Error("unsubscribe_failed");
          await existing.unsubscribe();
        }
        localStorage.removeItem(consentKey);
        setDone(false);
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("permission_denied");

      if (vapid && "PushManager" in window) {
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapid),
        });
        const response = await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(subscription.toJSON()),
        });
        if (!response.ok) {
          await subscription.unsubscribe();
          throw new Error("subscribe_failed");
        }
      }
      localStorage.setItem(consentKey, "true");
      setDone(true);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2 text-center">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        className="rounded-full border border-stone-300 px-4 py-1.5 text-sm font-medium hover:bg-stone-100 disabled:opacity-60"
      >
        🔔 {done ? disableLabel : label}
      </button>
      {error && <p role="alert" className="text-xs text-red-700">{errorLabel}</p>}
    </div>
  );
}
