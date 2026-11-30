/**
 * Championship (futures) odds from ESPN's public core API, which carries DraftKings prices. Team names are
 * resolved from ESPN's team list for the league. Everything here is cached for an hour by Next's fetch cache.
 */

export interface FuturesMarketDef {
  slug: string;
  /** Short label used in navigation and headings. */
  label: string;
  /** What is being won, for copy: "the Super Bowl". */
  prize: string;
  sport: string;
  league: string;
  /** Matches the market's name in the ESPN feed. */
  match: RegExp;
}

export const FUTURES_MARKETS: FuturesMarketDef[] = [
  { slug: "super-bowl", label: "Super Bowl", prize: "the Super Bowl", sport: "football", league: "nfl", match: /super bowl winner/i },
  { slug: "nba-championship", label: "NBA Finals", prize: "the NBA championship", sport: "basketball", league: "nba", match: /^nba\s*-\s*winner$/i },
  { slug: "stanley-cup", label: "Stanley Cup", prize: "the Stanley Cup", sport: "hockey", league: "nhl", match: /stanley cup\s*-\s*winner/i },
  {
    slug: "college-football-playoff",
    label: "College Football Playoff",
    prize: "the College Football Playoff national championship",
    sport: "football",
    league: "college-football",
    match: /^ncaa\(f\)\s*-\s*championship$/i,
  },
  { slug: "world-series", label: "World Series", prize: "the World Series", sport: "baseball", league: "mlb", match: /world series\s*-\s*winner/i },
];

export function getFuturesMarket(slug: string): FuturesMarketDef | undefined {
  return FUTURES_MARKETS.find((m) => m.slug === slug);
}

export interface FuturesRow {
  team: string;
  american: number;
  decimal: number;
  /** Implied probability straight from the price, 0–1. */
  implied: number;
  /** Fair probability with the book's margin spread out proportionally, 0–1. */
  fair: number;
}

export interface FuturesBoard {
  market: FuturesMarketDef;
  season: number;
  book: string;
  rows: FuturesRow[];
  /** Sum of implied probabilities minus 1 (0.25 = 25% overround). */
  overround: number;
}

type Json = Record<string, unknown>;

/** "+300" / "-150" / "EVEN" -> American number, or null. */
export function parseAmerican(value: unknown): number | null {
  const s = String(value ?? "").trim().toUpperCase();
  if (s === "EVEN" || s === "EV") return 100;
  const n = Number(s.replace(/^\+/, ""));
  if (!Number.isFinite(n) || Math.abs(n) < 100) return null;
  return n;
}

export const americanToDecimalNum = (a: number) => (a > 0 ? 1 + a / 100 : 1 + 100 / -a);

/** Turns a list of (team, American price) into rows with implied and fair probabilities, favorites first. */
export function buildRows(prices: { team: string; american: number }[]): { rows: FuturesRow[]; overround: number } {
  const base = prices.map((p) => {
    const decimal = americanToDecimalNum(p.american);
    return { team: p.team, american: p.american, decimal, implied: 1 / decimal };
  });
  const total = base.reduce((sum, r) => sum + r.implied, 0);
  const rows = base.map((r) => ({ ...r, fair: total > 0 ? r.implied / total : 0 })).sort((a, b) => b.implied - a.implied);
  return { rows, overround: total - 1 };
}

async function getJson(url: string): Promise<unknown | null> {
  try {
    const res = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(10000), headers: { Accept: "application/json" } });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

const core = (m: FuturesMarketDef) => `https://sports.core.api.espn.com/v2/sports/${m.sport}/leagues/${m.league}`;

async function teamNames(m: FuturesMarketDef): Promise<Map<string, string>> {
  // College football's full team list is over 2 MB (too big to cache); its few futures teams are looked up one by one.
  if (m.league === "college-football") return new Map();
  const data = (await getJson(`https://site.api.espn.com/apis/site/v2/sports/${m.sport}/${m.league}/teams?limit=1000`)) as Json | null;
  const teams = ((((data?.sports as Json[])?.[0]?.leagues as Json[])?.[0]?.teams as Json[]) ?? []).map((t) => t.team as Json);
  return new Map(teams.map((t) => [String(t.id), String(t.displayName ?? t.name ?? "")]));
}

const teamIdFromRef = (ref: unknown) => /\/teams\/(\d+)/.exec(String(ref ?? ""))?.[1] ?? null;

/** Loads the current season's market from ESPN. Returns null when the feed has nothing for it. */
export async function loadFuturesBoard(m: FuturesMarketDef): Promise<FuturesBoard | null> {
  const seasonData = (await getJson(`${core(m)}/season`)) as Json | null;
  const year = Number(seasonData?.year) || new Date().getUTCFullYear();
  // Once a season has ended (MLB in November), its futures market is settled: look at next season first.
  const ended = seasonData?.endDate ? Date.parse(String(seasonData.endDate)) < Date.now() : false;
  for (const season of ended ? [year + 1, year] : [year, year + 1]) {
    const list = (await getJson(`${core(m)}/seasons/${season}/futures?limit=100`)) as Json | null;
    const item = ((list?.items as Json[]) ?? []).find((it) => m.match.test(String(it.name ?? "")));
    if (!item) continue;
    const provider = ((item.futures as Json[]) ?? [])[0];
    const books = ((provider?.books as Json[]) ?? []).filter((b) => b.team);
    if (books.length < 2) continue;
    const names = await teamNames(m);
    const prices: { team: string; american: number }[] = [];
    for (const b of books) {
      const id = teamIdFromRef((b.team as Json)?.$ref);
      let team = id ? names.get(id) : undefined;
      if (!team && (b.team as Json)?.$ref) {
        const t = (await getJson(String((b.team as Json).$ref).replace(/^http:/, "https:"))) as Json | null;
        team = t?.displayName ? String(t.displayName) : undefined;
      }
      const american = parseAmerican(b.value);
      if (team && american != null) prices.push({ team, american });
    }
    if (prices.length < 2) continue;
    const { rows, overround } = buildRows(prices);
    return { market: m, season, book: String((provider?.provider as Json)?.name ?? "DraftKings"), rows, overround };
  }
  return null;
}
