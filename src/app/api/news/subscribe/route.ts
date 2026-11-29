import { NextRequest, NextResponse } from "next/server";
import { addSubscription, isPushConfigured, removeSubscription, underRateLimit, PushSubscriptionJson } from "@/lib/news/push";
import { clientIp, isAllowedPushEndpoint, parsePushSubscription, readSmallJson } from "@/lib/security";

const MAX_BODY_BYTES = 4096;
/** Sign-up and sign-out calls allowed per IP per hour; a real browser needs one or two. */
const HOURLY_LIMIT = 20;

export const dynamic = "force-dynamic";

function isValidSubscription(body: unknown): body is { subscription: PushSubscriptionJson } {
  return !!body && typeof body === "object" && parsePushSubscription((body as { subscription?: unknown }).subscription) != null;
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
    body = await readSmallJson(request, MAX_BODY_BYTES);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!isValidSubscription(body)) {
    return NextResponse.json({ error: "Missing or malformed subscription" }, { status: 400 });
  }
  await addSubscription(parsePushSubscription(body.subscription)!);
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
    body = await readSmallJson(request, MAX_BODY_BYTES);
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
