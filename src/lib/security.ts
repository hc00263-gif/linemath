import { timingSafeEqual } from "crypto";

/** Hosts run by the browser vendors' push services. A subscription pointing anywhere else is not a
 * real browser registration, and accepting it would let anyone make our server POST to a URL they
 * choose (web-push delivers to whatever endpoint is stored). */
const PUSH_HOST_SUFFIXES = [
  "fcm.googleapis.com", // Chrome, Edge (Chromium), Opera, Samsung
  "android.googleapis.com",
  "updates.push.services.mozilla.com", // Firefox
  "push.services.mozilla.com",
  "notify.windows.com", // legacy Edge / Windows
  "push.apple.com", // Safari (web.push.apple.com)
];

export const MAX_PUSH_ENDPOINT_LENGTH = 1024;

export function isAllowedPushEndpoint(endpoint: string): boolean {
  if (endpoint.length > MAX_PUSH_ENDPOINT_LENGTH) return false;
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port !== "" || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  return PUSH_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

/** Constant-time string comparison for shared secrets. */
export function safeEqual(provided: string | null | undefined, expected: string): boolean {
  if (typeof provided !== "string") return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Best-effort client IP from Vercel's forwarding headers. */
export function clientIp(headers: Headers): string {
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
