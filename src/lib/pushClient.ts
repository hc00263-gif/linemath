"use client";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

export type PushResult = { ok: true; subscription: PushSubscriptionJSON } | { ok: false; reason: "unsupported" | "unconfigured" | "denied" | "error" };

function urlBase64ToUint8Array(base64Url: string): Uint8Array {
  const padding = "=".repeat((4 - (base64Url.length % 4)) % 4);
  const base64 = (base64Url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export function pushSupported(): boolean {
  return typeof window !== "undefined" && !!VAPID_PUBLIC_KEY && "serviceWorker" in navigator && "PushManager" in window;
}

/** This browser's push subscription, asking for notification permission and subscribing if needed. */
export async function ensurePushSubscription(): Promise<PushResult> {
  if (!VAPID_PUBLIC_KEY) return { ok: false, reason: "unconfigured" };
  if (!pushSupported()) return { ok: false, reason: "unsupported" };
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return { ok: false, reason: permission === "denied" ? "denied" : "error" };
    await navigator.serviceWorker.register("/sw.js");
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    const subscription =
      existing ??
      (await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      }));
    return { ok: true, subscription: subscription.toJSON() };
  } catch {
    return { ok: false, reason: "error" };
  }
}
