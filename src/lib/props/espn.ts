import { PROP_LEAGUES, STATS, readStat, type PostedLine, type PropGame, type PropLeague } from "./stats";

/**
 * Upcoming games, rosters, game logs and DraftKings prop lines from ESPN's public JSON. The feed is
 * unofficial, so every read is tolerant: a missing piece means "no posted line", never a crash.
 */

type Json = Record<string, unknown>;
const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const arr = (v: unknown): Json[] => (Array.isArray(v) ? (v as Json[]) : []);
const str = (v: unknown): string => (v == null ? "" : String(v));

async function getJson(url: string, revalidate: number): Promise<Json | null> {
  try {
    const res = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(9000), headers: { Accept: "application/json" } });
    return res.ok ? ((await res.json()) as Json) : null;
  } catch {
    return null;
  }
}

const sportOf = (league: PropLeague) => PROP_LEAGUES.find((l) => l.slug === league)!.sport;
const site = (league: PropLeague) => `https://site.api.espn.com/apis/site/v2/sports/${sportOf(league)}/${league}`;
const web = (league: PropLeague) => `https://site.web.api.espn.com/apis/common/v3/sports/${sportOf(league)}/${league}`;

export interface SlatePlayer {
  id: string;
  name: string;
  team: string;
  position: string;
}

export interface SlateGame {
  id: string;
  away: string;
  home: string;
  start: string;
  players: SlatePlayer[];
}

const ET_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
const compactDay = (d: Date) => ET_DAY.format(d).replace(/-/g, "");

/** ESPN rosters are a flat list (NBA) or grouped by position (NFL, NHL). */
export function parseRoster(data: unknown, team: string): SlatePlayer[] {
  return arr(obj(data).athletes)
    .flatMap((a) => (Array.isArray(a.items) ? arr(a.items) : [a]))
    .map((p) => ({ id: str(p.id), name: str(p.displayName ?? p.fullName), team, position: str(obj(p.position).abbreviation) }))
    .filter((p) => /^\d+$/.test(p.id) && p.name);
}

/** Games not yet started: today and tomorrow, or the coming week for the NFL. */
export async function loadSlate(league: PropLeague, now: Date = new Date()): Promise<SlateGame[]> {
  // One request per day: the feed answers 400 to a date range.
  const days = Array.from({ length: league === "nfl" ? 8 : 2 }, (_, i) => compactDay(new Date(now.getTime() + i * 86_400_000)));
  const boards = await Promise.all(days.map((d) => getJson(`${site(league)}/scoreboard?dates=${d}`, 600)));
  const games = boards
    .flatMap((b) => arr(b?.events))
    .filter((e) => str(obj(obj(e.status).type).state) === "pre")
    .map((e) => {
      const sides = arr(arr(e.competitions)[0]?.competitors);
      const side = (which: string) => obj(sides.find((s) => s.homeAway === which)?.team);
      return { id: str(e.id), start: str(e.date), home: side("home"), away: side("away") };
    })
    .filter((g) => /^\d+$/.test(g.id) && g.home.id && g.away.id);
  const teams = new Map(games.flatMap((g) => [g.home, g.away]).map((t) => [str(t.id), str(t.abbreviation)]));
  const rosters = new Map(
    await Promise.all(
      [...teams].map(async ([id, abbr]) => [id, parseRoster(await getJson(`${site(league)}/teams/${id}/roster`, 43_200), abbr)] as const),
    ),
  );
  return games.map((g) => ({
    id: g.id,
    start: g.start,
    away: str(g.away.displayName),
    home: str(g.home.displayName),
    players: [g.away, g.home]
      .flatMap((t) => rosters.get(str(t.id)) ?? [])
      // Linemen, defenders and kickers have none of the NFL stats we check.
      .filter((p) => league !== "nfl" || ["QB", "RB", "FB", "WR", "TE"].includes(p.position)),
  }));
}

export function parseGameLog(league: PropLeague, data: unknown): PropGame[] {
  const log = obj(data);
  const names = Array.isArray(log.names) ? (log.names as string[]) : [];
  const events = obj(log.events);
  const minutes = names.indexOf("minutes");
  const games = new Map<string, PropGame>();
  for (const season of arr(log.seasonTypes)) {
    if (/pre-?season|all-?star|pro bowl/i.test(str(season.displayName))) continue;
    for (const row of arr(season.categories).flatMap((c) => arr(c.events))) {
      const id = str(row.eventId);
      const event = obj(events[id]);
      const stats = Array.isArray(row.stats) ? (row.stats as unknown[]).map(str) : [];
      if (!event.gameDate || stats.length === 0) continue;
      if (minutes >= 0 && Number(stats[minutes]) === 0) continue;
      const values: Record<string, number> = {};
      for (const def of STATS[league]) {
        const v = readStat(def, names, stats);
        if (v !== null) values[def.key] = v;
      }
      if (Object.keys(values).length === 0) continue;
      games.set(id, { date: str(event.gameDate), opponent: str(obj(event.opponent).abbreviation), home: event.atVs !== "@", values });
    }
  }
  return [...games.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

function american(item: Json): number | null {
  const n = Number(str(obj(obj(item.odds).american).value).replace(/^\+/, "").replace(/^even$/i, "100"));
  return Number.isFinite(n) && Math.abs(n) >= 100 ? n : null;
}

/**
 * A player's over/under lines. The feed lists each market twice without naming the side; the over comes
 * first. (Checked 2026-12-22 against the "N+" milestone prices: 403 of 403 NBA and NHL props.)
 */
export function parseLines(league: PropLeague, items: unknown[], athleteId: string): PostedLine[] {
  const pairs = new Map<string, { line: number; price: number | null; updated: string }[]>();
  for (const raw of items) {
    const item = obj(raw);
    if (!str(obj(item.athlete).$ref).includes(`/athletes/${athleteId}?`)) continue;
    const market = str(obj(item.type).name).replace(/\s*\(incl\. overtime\)$/i, "");
    const def = STATS[league].find((d) => d.market === market);
    const line = Number(obj(obj(item.current).target).value);
    if (!def || !Number.isFinite(line)) continue;
    pairs.set(def.key, [...(pairs.get(def.key) ?? []), { line, price: american(item), updated: str(item.lastUpdated) }]);
  }
  const out: PostedLine[] = [];
  for (const [stat, sides] of pairs) {
    // Anything other than one matching pair is ambiguous, so it isn't shown.
    if (sides.length !== 2 || sides[0].line !== sides[1].line) continue;
    out.push({ stat, line: sides[0].line, over: sides[0].price, under: sides[1].price, updated: sides[0].updated || null });
  }
  return out;
}

async function loadLines(league: PropLeague, eventId: string, athleteId: string): Promise<PostedLine[]> {
  const base = `https://sports.core.api.espn.com/v2/sports/${sportOf(league)}/leagues/${league}/events/${eventId}/competitions/${eventId}/odds/100/propBets?limit=1000`;
  const first = await getJson(base, 600);
  if (!first) return [];
  const pages = Math.min(4, Number(first.pageCount) || 1);
  const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => getJson(`${base}&page=${i + 2}`, 600)));
  return parseLines(league, [first, ...rest].flatMap((p) => arr(p?.items)), athleteId);
}

export interface PlayerProps {
  id: string;
  name: string;
  team: string;
  next: { away: string; home: string; start: string } | null;
  games: PropGame[];
  lines: PostedLine[];
}

export async function loadPlayer(league: PropLeague, athleteId: string): Promise<PlayerProps | null> {
  const [slate, profile, log] = await Promise.all([
    loadSlate(league),
    getJson(`${web(league)}/athletes/${athleteId}`, 86_400),
    getJson(`${web(league)}/athletes/${athleteId}/gamelog`, 1800),
  ]);
  const game = slate.find((g) => g.players.some((p) => p.id === athleteId));
  const athlete = obj(profile?.athlete);
  const listed = game?.players.find((p) => p.id === athleteId);
  const name = listed?.name || str(athlete.displayName);
  if (!name) return null;
  return {
    id: athleteId,
    name,
    team: listed?.team || str(obj(athlete.team).abbreviation),
    next: game ? { away: game.away, home: game.home, start: game.start } : null,
    games: parseGameLog(league, log),
    lines: game ? await loadLines(league, game.id, athleteId) : [],
  };
}

export async function searchPlayers(league: PropLeague, query: string): Promise<{ id: string; name: string }[]> {
  const params = new URLSearchParams({ query, limit: "8", type: "player", sport: sportOf(league), league });
  const data = await getJson(`https://site.web.api.espn.com/apis/common/v3/search?${params}`, 86_400);
  return arr(data?.items)
    .map((i) => ({ id: str(i.id), name: str(i.displayName) }))
    .filter((p) => /^\d+$/.test(p.id) && p.name);
}
