import { Redis } from "@upstash/redis";
import { loadGameLines, loadGameLog, loadSlate } from "./espn";
import { buildDefense, type DefenseTable } from "./defense";
import { chooseTest, gradePick, rowsFor, sortRows, type Sheet, type SheetRow, type TestPick } from "./sheet";
import type { PropLeague } from "./stats";

/** Builds the daily sheets on a schedule and stores them, so page views never touch ESPN. */

const K = {
  sheet: (l: PropLeague) => `props:v1:sheet:${l}`,
  /** Hash of US Eastern day -> that day's test picks. */
  test: (l: PropLeague) => `props:v1:test:${l}`,
  defense: "props:v1:nfl-defense",
};
const FRESH_MS = 45 * 60_000;
const TEST_FROM_HOUR = 12;

let writer: Redis | null = null;
let reader: Redis | null = null;
const configured = () => Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
const connect = (cache?: RequestCache) => new Redis({ url: process.env.UPSTASH_REDIS_REST_URL!, token: process.env.UPSTASH_REDIS_REST_TOKEN!, ...(cache ? { cache } : {}) });
const write = () => (writer ??= connect());
/** Cacheable reads keep the pages static between refreshes. */
const read = () => (reader ??= connect("default"));

const parse = <T,>(raw: unknown): T => (typeof raw === "string" ? (JSON.parse(raw) as T) : (raw as T));
const ET = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });

export function etClock(d: Date): { day: string; hour: number } {
  const p = Object.fromEntries(ET.formatToParts(d).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

/** Runs `work` over `items`, at most `limit` at a time. */
export async function pool<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await work(items[i]);
      }
    }),
  );
  return out;
}

export async function collectRows(league: PropLeague, now: Date): Promise<SheetRow[]> {
  const games = await loadSlate(league, now);
  const lines = await pool(games, 6, (g) => loadGameLines(league, g.id));
  const jobs = games.flatMap((g, i) => {
    const matchup = `${g.away} at ${g.home}`;
    return g.players.flatMap((p) => {
      const posted = lines[i].get(p.id);
      return posted ? [{ player: p, posted, game: { id: g.id, matchup, start: g.start } }] : [];
    });
  });
  const logs = new Map(await pool([...new Set(jobs.map((j) => j.player.id))], 12, async (id) => [id, await loadGameLog(league, id)] as const));
  return sortRows(jobs.flatMap((j) => rowsFor(league, j.player, j.game, j.posted, logs.get(j.player.id) ?? [])));
}

async function gradeTests(league: PropLeague, now: Date): Promise<number> {
  const all = (await write().hgetall<Record<string, unknown>>(K.test(league))) ?? {};
  let graded = 0;
  for (const [day, raw] of Object.entries(all)) {
    const picks = parse<TestPick[]>(raw);
    const due = picks.filter((p) => !p.result && now.getTime() - Date.parse(p.start) > 4 * 3_600_000);
    if (due.length === 0) continue;
    const logs = new Map(await pool([...new Set(due.map((p) => p.id))], 8, async (id) => [id, await loadGameLog(league, id)] as const));
    const next = picks.map((p) => (due.includes(p) ? gradePick(p, logs.get(p.id) ?? [], now) : p));
    const changed = next.filter((p, i) => p.result !== picks[i].result).length;
    if (changed > 0) {
      await write().hset(K.test(league), { [day]: JSON.stringify(next) });
      graded += changed;
    }
  }
  return graded;
}

export async function buildSheet(league: PropLeague, now: Date = new Date()) {
  if (!configured()) return { skipped: "not configured" };
  const previous = await write().get(K.sheet(league));
  if (previous && now.getTime() - Date.parse(parse<Sheet>(previous).updated) < FRESH_MS) return { skipped: "fresh" };
  const rows = await collectRows(league, now);
  await write().set(K.sheet(league), JSON.stringify({ league, updated: now.toISOString(), rows } satisfies Sheet), { ex: 7 * 86_400 });

  // The test is set once a day, after noon Eastern when lines are up, and never changed afterwards.
  const { day, hour } = etClock(now);
  let tested = 0;
  if (hour >= TEST_FROM_HOUR) {
    const picks = chooseTest(rows.filter((r) => etClock(new Date(r.start)).day === day), now);
    if (picks.length > 0 && (await write().hsetnx(K.test(league), day, JSON.stringify(picks)))) tested = picks.length;
  }
  return { rows: rows.length, tested, graded: await gradeTests(league, now) };
}

export async function buildDefenseTable(now: Date = new Date()) {
  if (!configured()) return { skipped: "not configured" };
  const previous = await write().get(K.defense);
  if (previous && now.getTime() - Date.parse(parse<DefenseTable>(previous).updated) < 20 * 3_600_000) return { skipped: "fresh" };
  // NFL seasons are named for the year they start; January and February belong to the previous one.
  const season = now.getUTCMonth() < 7 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
  const res = await fetch(`https://github.com/nflverse/nflverse-data/releases/download/stats_player/stats_player_week_${season}.csv`, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  if (!res.ok) return { skipped: `nflverse ${res.status}` };
  const table = buildDefense(await res.text(), season, now.toISOString());
  if (!table) return { skipped: "no rows" };
  await write().set(K.defense, JSON.stringify(table));
  return { week: table.week };
}

async function readKey<T>(key: string): Promise<T | null> {
  if (!configured()) return null;
  try {
    const raw = await read().get(key);
    return raw ? parse<T>(raw) : null;
  } catch {
    return null;
  }
}

export const getSheet = (league: PropLeague) => readKey<Sheet>(K.sheet(league));
export const getDefense = () => readKey<DefenseTable>(K.defense);

export async function getTests(league: PropLeague): Promise<{ day: string; picks: TestPick[] }[]> {
  if (!configured()) return [];
  try {
    const all = (await read().hgetall<Record<string, unknown>>(K.test(league))) ?? {};
    return Object.entries(all)
      .map(([day, raw]) => ({ day, picks: parse<TestPick[]>(raw) }))
      .sort((a, b) => b.day.localeCompare(a.day));
  } catch {
    return [];
  }
}
