import { NextRequest, NextResponse } from "next/server";
import { loadPlayer } from "@/lib/props/espn";
import { isPropLeague } from "@/lib/props/stats";
import { underRateLimit } from "@/lib/news/push";
import { clientIp } from "@/lib/security";

export const maxDuration = 30;

/** One player's game log and posted lines. */
export async function GET(request: NextRequest) {
  const league = request.nextUrl.searchParams.get("league");
  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!isPropLeague(league) || !/^\d{1,10}$/.test(id)) return NextResponse.json({ error: "Unknown player" }, { status: 400 });
  if (!(await underRateLimit(`props:${clientIp(request.headers)}`, 200, 3600))) {
    return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
  }
  const player = await loadPlayer(league, id);
  if (!player) return NextResponse.json({ error: "We couldn't load that player. Try again in a minute." }, { status: 404 });
  return NextResponse.json({ player }, { headers: { "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1800" } });
}
