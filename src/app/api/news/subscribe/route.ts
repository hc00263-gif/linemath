import { NextRequest, NextResponse } from "next/server";
import { addSubscription, isPushConfigured, removeSubscription, underRateLimit, PushSubscriptionJson } from "@/lib/news/push";
import { clientIp, isAllowedPushEndpoint } from "@/lib/security";

const MAX_BODY_BYTES = 4096;
/** Sign-up and sign-out calls allowed per IP per hour; a real browser needs one or two. */
const HOURLY_LIMIT = 20;

async function readJson(request: NextRequest): Promise<unknown> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new Error("too large");
  return JSON.parse(text);
}

export const dynamic = "force-dynamic";

function isValidSubscription(body: unknown): body is { subscription: PushSubscriptionJson } {
  if (!body || typeof body !== "object") return false;
  const sub = (body as { subscription?: unknown }).subscription;
  if (!sub || typeof sub !== "object") return false;
  const { endpoint, keys } = sub as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  return (
    typeof endpoint === "string" &&
    isAllowedPushEndpoint(endpoint) &&
    !!keys &&
    typeof keys.p256dh === "string" &&
    typeof keys.auth === "string" &&
    keys.p256dh.length <= 256 &&
    keys.auth.length <= 64
  );
}

/** Registers a browser's push subscription so it receives major breaking-news alerts. */
export async function POST(request: NextRequest) {
  if (!isPushConfigured()) {
    return NextResponse.json({ error: "Push notifications are not configured" }, { status: 500 });
  }
  if (!(await underRateLimit(`push:${clientIp(request.headers)}`, HOURLY_LIMIT, 3600))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!isValidSubscription(body)) {
    return NextResponse.json({ error: "Missing or malformed subscription" }, { status: 400 });
  }
  await addSubscription(body.subscription);
  return NextResponse.json({ ok: true });
}

/** Unregisters a browser's push subscription (called when the user turns alerts off). */
export async function DELETE(request: NextRequest) {
  if (!isPushConfigured()) {
    return NextResponse.json({ error: "Push notifications are not configured" }, { status: 500 });
  }
  if (!(await underRateLimit(`push:${clientIp(request.headers)}`, HOURLY_LIMIT, 3600))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const endpoint = (body as { endpoint?: unknown })?.endpoint;
  if (typeof endpoint !== "string" || !isAllowedPushEndpoint(endpoint)) {
    return NextResponse.json({ error: "Missing endpoint" }, { status: 400 });
  }
  await removeSubscription(endpoint);
  return NextResponse.json({ ok: true });
}
