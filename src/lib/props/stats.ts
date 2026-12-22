/** Player-prop markets, how to read each one from an ESPN game log, and the hit-rate maths. Pure and client-safe. */

export type PropLeague = "nba" | "nhl" | "nfl";

export const PROP_LEAGUES: { slug: PropLeague; label: string; sport: string }[] = [
  { slug: "nba", label: "NBA", sport: "basketball" },
  { slug: "nhl", label: "NHL", sport: "hockey" },
  { slug: "nfl", label: "NFL", sport: "football" },
];

export function isPropLeague(value: unknown): value is PropLeague {
  return PROP_LEAGUES.some((l) => l.slug === value);
}

export interface StatDef {
  key: string;
  label: string;
  /** Game-log columns added together. "a-b" columns ("4-9") count the first number. */
  columns: string[];
  /** The market's name in ESPN's prop feed, without the "(incl. overtime)" suffix. */
  market: string;
}

const THREES = "threePointFieldGoalsMade-threePointFieldGoalsAttempted";

export const STATS: Record<PropLeague, StatDef[]> = {
  nba: [
    { key: "pts", label: "Points", columns: ["points"], market: "Total Points" },
    { key: "reb", label: "Rebounds", columns: ["totalRebounds"], market: "Total Rebounds" },
    { key: "ast", label: "Assists", columns: ["assists"], market: "Total Assists" },
    { key: "3pm", label: "3-pointers made", columns: [THREES], market: "Total 3-Point Field Goals" },
    { key: "pra", label: "Points + rebounds + assists", columns: ["points", "totalRebounds", "assists"], market: "Total Points, Rebounds, and Assists" },
    { key: "pr", label: "Points + rebounds", columns: ["points", "totalRebounds"], market: "Total Points and Rebounds" },
    { key: "pa", label: "Points + assists", columns: ["points", "assists"], market: "Total Points and Assists" },
    { key: "ra", label: "Rebounds + assists", columns: ["totalRebounds", "assists"], market: "Total Assists and Rebounds" },
    { key: "stl", label: "Steals", columns: ["steals"], market: "Total Steals" },
    { key: "blk", label: "Blocks", columns: ["blocks"], market: "Total Blocks" },
  ],
  nhl: [
    { key: "sog", label: "Shots on goal", columns: ["shotsTotal"], market: "Total Shots on Goal" },
    { key: "pts", label: "Points", columns: ["points"], market: "Total Points" },
    { key: "ast", label: "Assists", columns: ["assists"], market: "Total Assists" },
    { key: "g", label: "Goals", columns: ["goals"], market: "Total Goals" },
    { key: "sv", label: "Saves", columns: ["saves"], market: "Total Saves" },
  ],
  nfl: [
    { key: "recyd", label: "Receiving yards", columns: ["receivingYards"], market: "Total Receiving Yards" },
    { key: "rec", label: "Receptions", columns: ["receptions"], market: "Total Receptions" },
    { key: "rushyd", label: "Rushing yards", columns: ["rushingYards"], market: "Total Rushing Yards" },
    { key: "car", label: "Carries", columns: ["rushingAttempts"], market: "Total Carries" },
    { key: "passyd", label: "Passing yards", columns: ["passingYards"], market: "Total Passing Yards" },
    { key: "cmp", label: "Completions", columns: ["completions"], market: "Total Pass Completions" },
    { key: "att", label: "Pass attempts", columns: ["passingAttempts"], market: "Total Passing Attempts" },
    { key: "ptd", label: "Passing touchdowns", columns: ["passingTouchdowns"], market: "Total Passing Touchdowns" },
    { key: "int", label: "Interceptions thrown", columns: ["interceptions"], market: "Total Passing Interceptions" },
    { key: "rryd", label: "Rushing + receiving yards", columns: ["rushingYards", "receivingYards"], market: "Total Rushing Plus Receiving Yards" },
    { key: "pryd", label: "Passing + rushing yards", columns: ["passingYards", "rushingYards"], market: "Total Passing Plus Rushing Yards" },
  ],
};

export interface PropGame {
  /** ESPN event id. */
  event: string;
  date: string;
  opponent: string;
  home: boolean;
  /** Value per stat key. */
  values: Record<string, number>;
}

/** Reads one stat from a game-log row, or null when this player's log doesn't carry it. */
export function readStat(def: StatDef, names: string[], row: string[]): number | null {
  let total = 0;
  for (const column of def.columns) {
    const i = names.indexOf(column);
    if (i < 0) return null;
    // "4-9" is made-attempted, but a plain negative ("-3" rushing yards) keeps its sign.
    const cell = (row[i] ?? "").trim().replace(/,/g, "");
    const n = Number(/^\d+-\d+$/.test(cell) ? cell.split("-")[0] : cell);
    if (cell === "" || !Number.isFinite(n)) return null;
    total += n;
  }
  return total;
}

export type Side = "over" | "under";

export interface HitRate {
  games: number;
  hits: number;
  pushes: number;
  /** Hits as a share of games that weren't pushes, 0–1; null with no decided games. */
  rate: number | null;
}

export function hitRate(values: number[], line: number, side: Side): HitRate {
  let hits = 0;
  let pushes = 0;
  for (const v of values) {
    if (v === line) pushes++;
    else if (side === "over" ? v > line : v < line) hits++;
  }
  const decided = values.length - pushes;
  return { games: values.length, hits, pushes, rate: decided > 0 ? hits / decided : null };
}

/** 95% Wilson interval: the range of true rates that fit `hits` out of `n`. */
export function plausibleRange(hits: number, n: number): [number, number] | null {
  if (n <= 0) return null;
  const z = 1.96;
  const p = hits / n;
  const d = 1 + (z * z) / n;
  const mid = (p + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export interface PostedLine {
  stat: string;
  line: number;
  /** American prices; null when the feed posts the line without a price. */
  over: number | null;
  under: number | null;
  updated: string | null;
}
