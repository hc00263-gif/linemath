import { Redis } from "@upstash/redis";
import { isHubConfigured } from "@/lib/hub/store";
import { FUTURES_MARKETS, loadFuturesBoard, type FuturesBoard } from "./espn";

/**
 * One snapshot per championship market per US Eastern day (team -> American price), kept for 45 days, so
 * the board can show how each price moved over the last week.
 */

const TTL = 45 * 24 * 3600;
const key = (market: string, day: string) => `fut:v1:${market}:${day}`;
const ET_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
export const etDay = (d: Date) => ET_DAY.format(d);

let client: Redis | null = null;
function redis(): Redis {
  if (!client) client = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL!, token: process.env.UPSTASH_REDIS_REST_TOKEN! });
  return client;
}

/** Called by the ingest job: stores today's prices for any market that has no snapshot yet today. */
export async function snapshotFutures(now: Date = new Date()): Promise<{ saved: number }> {
  if (!isHubConfigured()) return { saved: 0 };
  const r = redis();
  const day = etDay(now);
  let saved = 0;
  for (const m of FUTURES_MARKETS) {
    if (await r.exists(key(m.slug, day))) continue;
    const board = await loadFuturesBoard(m);
    if (!board) continue;
    await r.hset(key(m.slug, day), Object.fromEntries(board.rows.map((row) => [row.team, row.american])));
    await r.expire(key(m.slug, day), TTL);
    saved++;
  }
  return { saved };
}

/** Prices from about a week ago (the oldest snapshot within 7 days), for the movement column. */
export async function weekAgoPrices(board: FuturesBoard, now: Date = new Date()): Promise<{ day: string; prices: Record<string, number> } | null> {
  if (!isHubConfigured()) return null;
  try {
    const r = redis();
    for (let back = 7; back >= 1; back--) {
      const day = etDay(new Date(now.getTime() - back * 86400_000));
      const raw = await r.hgetall<Record<string, string | number>>(key(board.market.slug, day));
      if (raw && Object.keys(raw).length > 0) return { day, prices: Object.fromEntries(Object.entries(raw).map(([t, v]) => [t, Number(v)])) };
    }
  } catch {
    return null;
  }
  return null;
}
