import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { buildDefenseTable, buildSheet } from "@/lib/props/build";
import { isPropLeague } from "@/lib/props/stats";
import { safeEqual } from "@/lib/security";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Scheduled: rebuilds one league's sheet, sets or grades its daily test, and refreshes NFL defense stats. */
export async function POST(request: NextRequest) {
  const secret = process.env.NEWS_INGEST_SECRET;
  if (!secret || !safeEqual(request.headers.get("x-news-ingest-secret"), secret)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const league = request.nextUrl.searchParams.get("league");
  if (!isPropLeague(league)) return NextResponse.json({ error: "Unknown league" }, { status: 400 });
  const sheet = await buildSheet(league);
  const defense = league === "nfl" ? await buildDefenseTable() : undefined;
  if (!("skipped" in sheet)) revalidatePath(`/props/${league}`);
  if (!("skipped" in sheet) && (sheet.graded || sheet.tested)) revalidatePath("/props/record");
  return NextResponse.json({ league, sheet, defense });
}
