import { Redis } from "@upstash/redis";
import { HUB_LEAGUES } from "./leagues";
import { getHubBoard, getHubIndex, isHubConfigured } from "./store";
import { fairLine, mainLine } from "./games";
import { gameSlug, parseHubTime } from "./slugs";
import type { HubGame } from "./types";

/**
 * Line movement. Each time the odds hub publishes a new board, the scheduled ingest job appends a compact
 * snapshot of every upcoming game's main lines to a Redis list, so game pages can chart how the price
 * moved since we first saw it. A snapshot is only stored when something changed.
 */

export interface LineSnap {
  /** UTC ISO time of the board this came from. */
  t: string;
  /** Best moneyline decimal price per team. */
  ml?: Record<string, number>;
  /** Fair (no-vig) win probability per team, 0–1. */
  fair?: Record<string, number>;
  /** Main spread, quoted for the home team. */
  sp?: { point: number; decimal: number };
  /** Main total. */
  tot?: { point: number; over: number; under: number };
}

const KEEP = 400;
const TTL_SECONDS = 21 * 24 * 3600;
const key = (league: string, slug: string) => `lm:v1:g:${league}:${slug}`;
const lastKey = (league: string) => `lm:v1:last:${league}`;

let client: Redis | null = null;
function redis(): Redis {
  if (!client) client = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL!, token: process.env.UPSTASH_REDIS_REST_TOKEN! });
  return client;
}

const round = (x: number, places = 4) => Math.round(x * 10 ** places) / 10 ** places;

/** The compact snapshot of one game's main lines. Pure, so it is easy to test. */
export function snapshotGame(game: HubGame, t: string): LineSnap {
  const snap: LineSnap = { t };
  const ml = mainLine(game, "h2h").filter((s) => s.selection === game.home || s.selection === game.away);
  if (ml.length === 2) {
    snap.ml = Object.fromEntries(ml.map((s) => [s.selection, round(s.best.decimal)]));
    const fair = fairLine("h2h", ml);
    if (fair) snap.fair = Object.fromEntries(ml.map((s, i) => [s.selection, round(fair.probabilities[i])]));
  }
  const sp = mainLine(game, "spreads");
  const home = sp.find((s) => s.selection === game.home);
  if (home && home.point != null) snap.sp = { point: home.point, decimal: round(home.best.decimal) };
  const tot = mainLine(game, "totals");
  const over = tot.find((s) => s.selection === "Over");
  const under = tot.find((s) => s.selection === "Under");
  if (over && under && over.point != null) snap.tot = { point: over.point, over: round(over.best.decimal), under: round(under.best.decimal) };
  return snap;
}

/** True when two snapshots carry the same lines (time ignored). */
export function sameLines(a: LineSnap, b: LineSnap): boolean {
  const lines = (s: LineSnap) => JSON.stringify([s.ml ?? null, s.fair ?? null, s.sp ?? null, s.tot ?? null]);
  return lines(a) === lines(b);
}

const parse = (raw: unknown): LineSnap => (typeof raw === "string" ? JSON.parse(raw) : raw) as LineSnap;

/** Called by the ingest job. Records one snapshot per changed game for every board the hub updated. */
export async function recordLineHistory(now: Date = new Date()): Promise<{ boards: number; games: number }> {
  const summary = { boards: 0, games: 0 };
  if (!isHubConfigured()) return summary;
  const r = redis();
  // Boards are large, so the small index decides which ones are worth downloading.
  const [index, seen] = await Promise.all([getHubIndex(), r.mget<(string | null)[]>(HUB_LEAGUES.map((l) => lastKey(l.slug)))]);
  for (const [i, { slug: league }] of HUB_LEAGUES.entries()) {
    const last = seen[i];
    if (last && index?.leagues?.[league]?.updated === last) continue;
    const board = await getHubBoard(league);
    if (!board) continue;
    if (last === board.updated) continue;
    summary.boards++;
    for (const game of board.games) {
      if (parseHubTime(game.start).getTime() < now.getTime() - 3 * 3600_000) continue;
      const snap = snapshotGame(game, board.updated.endsWith("Z") ? board.updated : `${board.updated}Z`);
      if (!snap.ml && !snap.sp && !snap.tot) continue;
      const k = key(league, gameSlug(game));
      const prev = await r.lindex(k, -1);
      if (prev && sameLines(parse(prev), snap)) continue;
      await r.rpush(k, JSON.stringify(snap));
      await r.ltrim(k, -KEEP, -1);
      await r.expire(k, TTL_SECONDS);
      summary.games++;
    }
    await r.set(lastKey(league), board.updated, { ex: TTL_SECONDS });
  }
  return summary;
}

export async function getLineHistory(league: string, slug: string): Promise<LineSnap[]> {
  if (!isHubConfigured()) return [];
  try {
    const raw = (await redis().lrange(key(league, slug), 0, -1)) ?? [];
    return raw.map(parse);
  } catch {
    return [];
  }
}
