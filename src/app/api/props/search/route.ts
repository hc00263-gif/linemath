import { NextRequest, NextResponse } from "next/server";
import { searchPlayers } from "@/lib/props/espn";
import { isPropLeague } from "@/lib/props/stats";
import { underRateLimit } from "@/lib/news/push";
import { clientIp } from "@/lib/security";

/** Finds players who aren't on the upcoming slate. */
export async function GET(request: NextRequest) {
  const league = request.nextUrl.searchParams.get("league");
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  if (!isPropLeague(league) || q.length < 3 || q.length > 40) return NextResponse.json({ players: [] });
  if (!(await underRateLimit(`propsearch:${clientIp(request.headers)}`, 200, 3600))) return NextResponse.json({ players: [] }, { status: 429 });
  return NextResponse.json({ players: await searchPlayers(league, q) }, { headers: { "Cache-Control": "public, s-maxage=86400" } });
}
