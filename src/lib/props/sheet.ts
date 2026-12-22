import type { PlayerProps } from "./espn";
import type { PostedLine, PropGame, PropLeague, Side } from "./stats";

/** The daily hit-rate sheet and its public test. Pure and client-safe. */

/** [games over the line, games under it]; pushes are in neither. */
export type Split = [number, number];

export interface SheetRow {
  id: string;
  name: string;
  team: string;
  event: string;
  matchup: string;
  start: string;
  stat: string;
  line: number;
  over: number | null;
  under: number | null;
  l5: Split;
  l10: Split;
  season: Split;
}

export interface Sheet {
  league: PropLeague;
  updated: string;
  rows: SheetRow[];
}

/** Fewer decided games than this says too little to list. */
export const MIN_GAMES: Record<PropLeague, number> = { nba: 10, nhl: 10, nfl: 6 };

export function split(values: number[], line: number): Split {
  return [values.filter((v) => v > line).length, values.filter((v) => v < line).length];
}

export function rowsFor(
  league: PropLeague,
  player: Pick<PlayerProps, "id" | "name" | "team">,
  game: { id: string; matchup: string; start: string },
  lines: PostedLine[],
  log: PropGame[],
): SheetRow[] {
  return lines.flatMap((l) => {
    const values = log.map((g) => g.values[l.stat]).filter((v): v is number => v !== undefined);
    const season = split(values, l.line);
    if (season[0] + season[1] < MIN_GAMES[league]) return [];
    return [
      {
        id: player.id,
        name: player.name,
        team: player.team,
        event: game.id,
        matchup: game.matchup,
        start: game.start,
        stat: l.stat,
        line: l.line,
        over: l.over,
        under: l.under,
        l5: split(values.slice(0, 5), l.line),
        l10: split(values.slice(0, 10), l.line),
        season,
      },
    ];
  });
}

export const breakEven = (american: number) => (american > 0 ? 100 / (american + 100) : -american / (-american + 100));
export const rateOf = ([over, under]: Split, side: Side): number | null => (over + under === 0 ? null : (side === "over" ? over : under) / (over + under));

export interface SideView {
  side: Side;
  price: number | null;
  rate: number;
  need: number | null;
  /** Season hit rate minus the break-even rate; null without a price. */
  gap: number | null;
}

/** The side whose history looks better against its price (or simply hit more, when no price is posted). */
export function bestSide(row: SheetRow): SideView {
  const view = (side: Side): SideView => {
    const price = side === "over" ? row.over : row.under;
    const rate = rateOf(row.season, side) ?? 0;
    const need = price === null ? null : breakEven(price);
    return { side, price, rate, need, gap: need === null ? null : rate - need };
  };
  const o = view("over");
  const u = view("under");
  return (o.gap ?? o.rate) >= (u.gap ?? u.rate) ? o : u;
}

export function sortRows(rows: SheetRow[]): SheetRow[] {
  const score = (r: SheetRow) => {
    const b = bestSide(r);
    return b.gap ?? b.rate - 0.5238;
  };
  return [...rows].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

export interface TestPick {
  id: string;
  name: string;
  event: string;
  start: string;
  stat: string;
  line: number;
  side: Side;
  price: number;
  result?: "win" | "loss" | "push" | "void";
  actual?: number;
}

export const TEST_SIZE = 10;

/** The day's test: the ten biggest gaps, one per player, at ordinary prices, for games that haven't started. */
export function chooseTest(rows: SheetRow[], now: Date): TestPick[] {
  const seen = new Set<string>();
  const out: TestPick[] = [];
  for (const row of sortRows(rows)) {
    const b = bestSide(row);
    if (b.price === null || b.price < -200 || b.price > 200 || seen.has(row.id) || Date.parse(row.start) <= now.getTime()) continue;
    seen.add(row.id);
    out.push({ id: row.id, name: row.name, event: row.event, start: row.start, stat: row.stat, line: row.line, side: b.side, price: b.price });
    if (out.length === TEST_SIZE) break;
  }
  return out;
}

const VOID_AFTER_MS = 30 * 3_600_000;

/** Grades from the player's own log. A player who never appears in it didn't play, so the pick is void. */
export function gradePick(pick: TestPick, log: PropGame[], now: Date): TestPick {
  if (pick.result) return pick;
  const actual = log.find((g) => g.event === pick.event)?.values[pick.stat];
  if (actual === undefined) return now.getTime() - Date.parse(pick.start) > VOID_AFTER_MS ? { ...pick, result: "void" } : pick;
  const result = actual === pick.line ? "push" : actual > pick.line === (pick.side === "over") ? "win" : "loss";
  return { ...pick, actual, result };
}

export interface RecordTotals {
  wins: number;
  losses: number;
  pushes: number;
  /** Profit in units, betting 1 unit on every pick. */
  units: number;
  /** Average break-even rate of the decided picks. */
  need: number | null;
}

export function totals(picks: TestPick[]): RecordTotals {
  const decided = picks.filter((p) => p.result === "win" || p.result === "loss");
  const wins = decided.filter((p) => p.result === "win");
  const profit = wins.reduce((sum, p) => sum + 1 / breakEven(p.price) - 1, 0);
  return {
    wins: wins.length,
    losses: decided.length - wins.length,
    pushes: picks.filter((p) => p.result === "push").length,
    units: profit - (decided.length - wins.length),
    need: decided.length ? decided.reduce((sum, p) => sum + breakEven(p.price), 0) / decided.length : null,
  };
}
