import { NextRequest, NextResponse } from "next/server";
import { fetchAllSources } from "@/lib/news/rss";
import { filterUnseen, getRecentItems, isStoreConfigured, saveItems } from "@/lib/news/store";
import { alertable, classifyItems, pickUnsorted } from "@/lib/news/classify";
import { notifyMajorItems } from "@/lib/news/push";
import { isScheduledCall } from "@/lib/scheduler";
import { checkPriceAlerts, type CheckSummary } from "@/lib/alerts/store";
import { gradePickem } from "@/lib/pickem/store";
import { recordLineHistory } from "@/lib/hub/history";
import { snapshotFutures } from "@/lib/futures/store";
import { submitDailyPages } from "@/lib/indexnow";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Ingest endpoint, called on a schedule (QStash every 30 min, GitHub Actions as a backup) rather than
 * Vercel's own cron — the Hobby plan only allows once-daily cron jobs, far too slow
 * for "near real time" news. Only signed or shared-secret calls are accepted, so it can't be spammed
 * by an outsider who finds the URL.
 */
export async function POST(request: NextRequest) {
  if (!(await isScheduledCall(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isStoreConfigured()) {
    return NextResponse.json({ error: "News store is not configured (missing Upstash env vars)" }, { status: 500 });
  }

  // Price alerts ride on this schedule rather than a second cron and secret.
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
    // Save before sorting, so a slow model can never cost us a story.
    await saveItems(unseen);
    const unsorted = pickUnsorted(unseen, await getRecentItems(200));
    const classified = await classifyItems(unsorted);
    await saveItems(classified);

    try {
      await notifyMajorItems(alertable(classified));
    } catch (err) {
      // Push failures shouldn't fail the whole ingest run — the items are already saved.
      console.error(`[news] push notification step failed: ${err instanceof Error ? err.message : String(err)}`);
    }

    return NextResponse.json({
      ok: true,
      fetched: fetched.length,
      new: unseen.length,
      unsorted: unsorted.length,
      sorted: classified.length,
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
  return NextResponse.json({ ok: true, message: "Scheduled endpoint." });
}
