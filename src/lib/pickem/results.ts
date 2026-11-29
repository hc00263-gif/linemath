/**
 * Final scores for pick'em grading, from free public sources tried in order:
 *   1. results:v1:<league> in Redis (the odds hub, or a score already found by a source below)
 *   2. ESPN's public scoreboard JSON
 *   3. TheSportsDB's free public key
 * Each source is optional: a failure or a missing game just falls through to the next one.
 * Only team names and scores are read; nothing from these feeds is shown to users.
 */

export interface FinalScore {
  home: string;
  away: string;
  homeScore: number;
  awayScore: number;
  final: boolean;
}

export interface GameRef {
  league: string;
  home: string;
  away: string;
  /** UTC ISO kickoff. */
  start: string;
}

const ESPN_PATHS: Record<string, string> = {
  nfl: "football/nfl",
  nba: "basketball/nba",
  nhl: "hockey/nhl",
  ncaaf: "football/college-football",
  ufc: "mma/ufc",
};

/** TheSportsDB league ids. The free key returns only a few games per request, so it is a thin last resort. */
const SPORTSDB_LEAGUES: Record<string, string> = { nfl: "4391", nba: "4387", nhl: "4380" };

const ET_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });

/** Kickoff date in US Eastern, YYYY-MM-DD: the date the US scoreboards file a game under. */
export function etDate(startIso: string): string {
  return ET_DAY.format(new Date(/[zZ]|[+-]\d\d:\d\d$/.test(startIso) ? startIso : `${startIso}Z`));
}

/** Known spelling differences between odds feeds and scoreboards, keyed by nameKey. */
const ALIASES: Record<string, string> = {
  laclippers: "losangelesclippers",
  lalakers: "losangeleslakers",
  utahhockeyclub: "utahmammoth",
};

/** Loose team-name key: "St. Louis Blues" and "St Louis Blues" match. */
export function nameKey(name: string): string {
  const key = rawKey(name);
  return ALIASES[key] ?? key;
}

function rawKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");
}

/** Same team if the keys match, or one contains the other ("LA Clippers" vs "Los Angeles Clippers" won't, by design). */
export function sameTeam(a: string, b: string): boolean {
  const x = nameKey(a);
  const y = nameKey(b);
  if (!x || !y) return false;
  return x === y || (Math.min(x.length, y.length) >= 6 && (x.includes(y) || y.includes(x)));
}

interface Candidate {
  home: string;
  away: string;
  homeScore: number;
  awayScore: number;
  final: boolean;
}

/** Finds our game among a source's games, accepting a home/away swap (neutral sites, fights). */
export function matchGame(game: GameRef, candidates: Candidate[]): FinalScore | null {
  for (const c of candidates) {
    if (sameTeam(c.home, game.home) && sameTeam(c.away, game.away)) {
      return { home: game.home, away: game.away, homeScore: c.homeScore, awayScore: c.awayScore, final: c.final };
    }
    if (sameTeam(c.home, game.away) && sameTeam(c.away, game.home)) {
      return { home: game.home, away: game.away, homeScore: c.awayScore, awayScore: c.homeScore, final: c.final };
    }
  }
  return null;
}

type Json = Record<string, unknown>;
const num = (v: unknown) => (v == null || v === "" ? NaN : Number(v));

/** ESPN scoreboard events -> candidates. UFC events hold one competition per fight; winners are flagged, not scored. */
export function parseEspn(data: unknown): Candidate[] {
  const events = ((data as Json)?.events as Json[]) ?? [];
  const out: Candidate[] = [];
  for (const event of events) {
    for (const comp of (event.competitions as Json[]) ?? []) {
      const status = (comp.status as Json) ?? (event.status as Json);
      const completed = Boolean(((status?.type as Json) ?? {}).completed);
      const teams = ((comp.competitors as Json[]) ?? []).map((c) => ({
        name: String(((c.team as Json)?.displayName ?? (c.athlete as Json)?.displayName ?? "") as string),
        homeAway: c.homeAway,
        score: num(c.score),
        winner: c.winner === true,
      }));
      if (teams.length !== 2) continue;
      const home = teams.find((t) => t.homeAway === "home") ?? teams[0];
      const away = teams.find((t) => t !== home)!;
      // Team sports carry scores; fights carry a winner flag instead (scored 1-0 here).
      const flagged = home.winner || away.winner;
      const scored = Number.isFinite(home.score) && Number.isFinite(away.score) && !(flagged && home.score === away.score);
      if (!scored && !flagged) {
        out.push({ home: home.name, away: away.name, homeScore: NaN, awayScore: NaN, final: false });
        continue;
      }
      out.push({
        home: home.name,
        away: away.name,
        homeScore: scored ? home.score : Number(home.winner),
        awayScore: scored ? away.score : Number(away.winner),
        final: completed,
      });
    }
  }
  return out;
}

/** TheSportsDB eventsday -> candidates; final only when the status says finished and both scores exist. */
export function parseSportsDb(data: unknown): Candidate[] {
  const events = ((data as Json)?.events as Json[] | null) ?? [];
  return events.map((e) => {
    const homeScore = num(e.intHomeScore);
    const awayScore = num(e.intAwayScore);
    const status = String(e.strStatus ?? "");
    return {
      home: String(e.strHomeTeam ?? ""),
      away: String(e.strAwayTeam ?? ""),
      homeScore,
      awayScore,
      final: Number.isFinite(homeScore) && Number.isFinite(awayScore) && /^(FT|AOT|AP|AET|PEN|Match Finished|Final|Finished)/i.test(status),
    };
  });
}

async function getJson(url: string): Promise<unknown | null> {
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Memoised per grading run so many games on one day cost one request per source. */
export function createScoreSources() {
  const memo = new Map<string, Promise<Candidate[]>>();
  const load = (key: string, url: string, parse: (d: unknown) => Candidate[]) => {
    if (!memo.has(key)) memo.set(key, getJson(url).then((d) => (d ? parse(d) : [])));
    return memo.get(key)!;
  };

  async function espn(game: GameRef): Promise<FinalScore | null> {
    const path = ESPN_PATHS[game.league];
    if (!path) return null;
    const date = etDate(game.start).replace(/-/g, "");
    const extra = game.league === "ncaaf" ? "&groups=80&limit=300" : "";
    const games = await load(`espn:${game.league}:${date}`, `https://site.api.espn.com/apis/site/v2/sports/${path}/scoreboard?dates=${date}${extra}`, parseEspn);
    return matchGame(game, games);
  }

  async function sportsDb(game: GameRef): Promise<FinalScore | null> {
    const league = SPORTSDB_LEAGUES[game.league];
    if (!league) return null;
    const date = etDate(game.start);
    const games = await load(`tsdb:${league}:${date}`, `https://www.thesportsdb.com/api/v1/json/123/eventsday.php?d=${date}&l=${league}`, parseSportsDb);
    return matchGame(game, games);
  }

  /** First source with a final score wins; returns which one for logging. */
  return async function findFinal(game: GameRef): Promise<{ score: FinalScore; source: string } | null> {
    for (const [source, fn] of [["espn", espn], ["thesportsdb", sportsDb]] as const) {
      const score = await fn(game);
      if (score?.final) return { score, source };
    }
    return null;
  };
}
