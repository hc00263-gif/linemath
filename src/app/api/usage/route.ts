import { NextRequest, NextResponse } from "next/server";
import { clientIp, readSmallJson, safeEqual } from "@/lib/security";
import { underRateLimit } from "@/lib/news/push";
import { isBotAgent, isUsageEvent } from "@/lib/usage/events";
import { countUse, readUse } from "@/lib/usage/store";

export const dynamic = "force-dynamic";

/** Anonymous tally: "someone used this tool". Only a fixed event name is accepted and only a number is kept. */
export async function POST(request: NextRequest) {
  const done = new NextResponse(null, { status: 204 });
  if (isBotAgent(request.headers.get("user-agent")) || request.headers.get("sec-fetch-site") !== "same-origin") return done;
  try {
    const body = (await readSmallJson(request, 256)) as { event?: unknown } | null;
    if (!isUsageEvent(body?.event)) return done;
    if (await underRateLimit(`usage:${clientIp(request.headers)}`, 120, 3600)) await countUse(body.event);
  } catch {
    // A lost count never matters to the visitor.
  }
  return done;
}

/** The totals, for the site owner (`pnpm stats`). */
export async function GET(request: NextRequest) {
  const secret = process.env.STATS_KEY;
  if (!secret || !safeEqual(request.headers.get("x-stats-key"), secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ days: await readUse(30) });
}
