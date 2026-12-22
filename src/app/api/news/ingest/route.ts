import { NextRequest, NextResponse } from "next/server";
import { fetchAllSources } from "@/lib/news/rss";
import { filterUnseen, isStoreConfigured, saveItems } from "@/lib/news/store";
import { classifyItems } from "@/lib/news/classify";
import { notifyMajorItems } from "@/lib/news/push";
import { safeEqual } from "@/lib/security";
import { checkPriceAlerts, type CheckSummary } from "@/lib/alerts/store";
import { gradePickem } from "@/lib/pickem/store";
import { recordLineHistory } from "@/lib/hub/history";
import { snapshotFutures } from "@/lib/futures/store";
import { submitDailyPages } from "@/lib/indexnow";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Ingest endpoint, called on a schedule (GitHub Actions, every 5 min) rather than
 * Vercel's own cron — the Hobby plan only allows once-daily cron jobs, far too slow
 * for "near real time" news. Secured with a shared secret so it can't be spammed
 * by an outsider who finds the URL.
 */
export async function POST(request: NextRequest) {
  const expected = process.env.NEWS_INGEST_SECRET;
  if (!expected) {
    return NextResponse.json({ error: "NEWS_INGEST_SECRET is not configured" }, { status: 500 });
  }
  const provided = request.headers.get("x-news-ingest-secret");
  if (!safeEqual(provided, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isStoreConfigured()) {
    return NextResponse.json({ error: "News store is not configured (missing Upstash env vars)" }, { status: 500 });
  }

  // Price alerts ride on this every-5-minutes schedule rather than a second cron and secret.
  let alerts: CheckSummary | { error: string };
  try {
    alerts = await checkPriceAlerts();
  } catch (err) {
    console.error(`[alerts] check failed: ${err instanceof Error ? err.message : String(err)}`);
    alerts = { error: "alert check failed" };
  }
  let pickem: Awaited<ReturnType<typeof gradePickem>> | { error: string };
  try {
    pickem = await gradePickem();
  } catch (err) {
    console.error(`[pickem] grading failed: ${err instanceof Error ? err.message : String(err)}`);
    pickem = { error: "grading failed" };
  }

  // Line movement: one snapshot per changed game each time the odds hub publishes a board.
  let lines: Awaited<ReturnType<typeof recordLineHistory>> | { error: string };
  try {
    lines = await recordLineHistory();
  } catch (err) {
    console.error(`[lines] history failed: ${err instanceof Error ? err.message : String(err)}`);
    lines = { error: "line history failed" };
  }
  // Championship odds: one stored snapshot per market per day, for the weekly movement column.
  let futures: Awaited<ReturnType<typeof snapshotFutures>> | { error: string };
  try {
    futures = await snapshotFutures();
  } catch (err) {
    console.error(`[futures] snapshot failed: ${err instanceof Error ? err.message : String(err)}`);
    futures = { error: "futures snapshot failed" };
  }

  // Tell Bing and friends once a day that the odds pages changed.
  let indexNow: Awaited<ReturnType<typeof submitDailyPages>> | { error: string };
  try {
    indexNow = await submitDailyPages();
  } catch (err) {
    console.error(`[indexnow] ping failed: ${err instanceof Error ? err.message : String(err)}`);
    indexNow = { error: "indexnow failed" };
  }

  try {
    const fetched = await fetchAllSources();
    const unseen = await filterUnseen(fetched);
    const classified = await classifyItems(unseen);
    await saveItems(classified);

    try {
      await notifyMajorItems(classified);
    } catch (err) {
      // Push failures shouldn't fail the whole ingest run — the items are already saved.
      console.error(`[news] push notification step failed: ${err instanceof Error ? err.message : String(err)}`);
    }

    return NextResponse.json({
      ok: true,
      fetched: fetched.length,
      new: unseen.length,
      major: classified.filter((item) => item.isMajor === true).length,
      alerts,
      pickem,
      lines,
      futures,
      indexNow,
    });
  } catch (err) {
    console.error(`[news] ingest run failed: ${err instanceof Error ? err.message : String(err)}`);
    return NextResponse.json({ error: "Ingest run failed", alerts, pickem, lines, futures, indexNow }, { status: 500 });
  }
}

// Allow a quick manual/browser check that the route is alive without triggering a full run.
export async function GET() {
  return NextResponse.json({ ok: true, message: "POST with the x-news-ingest-secret header to run ingestion." });
}
