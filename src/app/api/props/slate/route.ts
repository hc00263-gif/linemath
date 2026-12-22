import { NextRequest, NextResponse } from "next/server";
import { loadSlate } from "@/lib/props/espn";
import { isPropLeague } from "@/lib/props/stats";

export const maxDuration = 30;

/** Upcoming games and both rosters for one league. Cached at the edge, so visitors rarely reach ESPN. */
export async function GET(request: NextRequest) {
  const league = request.nextUrl.searchParams.get("league");
  if (!isPropLeague(league)) return NextResponse.json({ error: "Unknown league" }, { status: 400 });
  const games = await loadSlate(league);
  const cache = games.length > 0 ? "public, s-maxage=600, stale-while-revalidate=3600" : "public, s-maxage=60";
  return NextResponse.json({ games }, { headers: { "Cache-Control": cache } });
}
