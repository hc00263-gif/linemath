import { pinnacleFairDecimal } from "./analysis";
import { isStale } from "./store";
import { gameSlug, parseHubTime as parse, slugify } from "./slugs";
import type { HubBoard, HubGame, HubSide, MarketKey } from "./types";

export { gameSlug, gamePath, slugify, teamPath } from "./slugs";

export function findGame(board: HubBoard, slug: string): HubGame | undefined {
  return board.games.find((g) => gameSlug(g) === slug);
}

/** Games still worth a page: not started, with at least a moneyline posted. */
export function upcomingGames(board: HubBoard, now: Date = new Date()): HubGame[] {
  if (isStale(board.updated, now)) return [];
  return board.games
    .filter((g) => parse(g.start).getTime() > now.getTime() && (g.markets.h2h?.length ?? 0) >= 2)
    .sort((a, b) => parse(a.start).getTime() - parse(b.start).getTime());
}

export interface TeamRef {
  name: string;
  slug: string;
}

/** Every team (or fighter) on a board, alphabetical. */
export function listTeams(board: HubBoard): TeamRef[] {
  const names = new Set<string>();
  for (const g of board.games) {
    names.add(g.home);
    names.add(g.away);
  }
  return [...names]
    .filter((n) => n && n.toLowerCase() !== "draw")
    .sort((a, b) => a.localeCompare(b))
    .map((name) => ({ name, slug: slugify(name) }));
}

export function findTeam(board: HubBoard, slug: string): TeamRef | undefined {
  return listTeams(board).find((t) => t.slug === slug);
}

export function gamesForTeam(games: HubGame[], team: string): HubGame[] {
  return games.filter((g) => g.home === team || g.away === team);
}

/**
 * The main line for spreads/totals: the one priced by the most books (alternate lines are thinner).
 * Moneyline returns every side. Sides come back away first, then home (or Over before Under).
 */
export function mainLine(game: HubGame, market: MarketKey): HubSide[] {
  const sides = game.markets[market] ?? [];
  if (sides.length === 0) return [];
  if (market === "h2h") {
    const rank = (s: HubSide) => (s.selection === game.away ? 0 : s.selection === "Draw" ? 1 : s.selection === game.home ? 2 : 3);
    return [...sides].sort((a, b) => rank(a) - rank(b));
  }
  const groups = new Map<number, HubSide[]>();
  for (const s of sides) {
    if (s.point == null) continue;
    const key = market === "spreads" ? Math.abs(s.point) : s.point;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  const books = (g: HubSide[]) => Math.min(...g.map((s) => Object.keys(s.books).length));
  const best = [...groups.values()].filter((g) => g.length === 2).sort((a, b) => books(b) - books(a))[0] ?? [];
  const first = market === "totals" ? "Over" : game.away;
  return [...best].sort((a, b) => Number(b.selection === first) - Number(a.selection === first));
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export interface FairLine {
  /** Fair (no-vig) win probability per side, same order as the input, summing to 1. */
  probabilities: number[];
  source: "pinnacle" | "consensus";
}

/**
 * No-vig probabilities for one complete market. Uses Pinnacle's price when it prices every side,
 * otherwise the median price across books ("consensus"), then removes the margin proportionally.
 */
export function fairLine(market: MarketKey, sides: HubSide[]): FairLine | null {
  if (sides.length < 2) return null;
  const pinnacle = sides.map((s) => pinnacleFairDecimal(market, s, sides));
  if (pinnacle.every((p): p is number => p != null && p > 1)) {
    return { probabilities: pinnacle.map((p) => 1 / p), source: "pinnacle" };
  }
  const medians = sides.map((s) => median(Object.values(s.books).filter((p) => p > 1)));
  if (medians.some((m) => !(m > 1))) return null;
  const implied = medians.map((m) => 1 / m);
  const total = implied.reduce((a, b) => a + b, 0);
  return { probabilities: implied.map((p) => p / total), source: "consensus" };
}

function american(decimal: number): string {
  if (!(decimal > 1)) return "";
  const a = decimal >= 2 ? Math.round((decimal - 1) * 100) : Math.round(-100 / (decimal - 1));
  return a > 0 ? `+${a}` : `${a}`;
}

/**
 * A short plain-English read of the market for one game — unique copy per page, generated from the
 * prices rather than templated filler.
 */
export function gameSummary(game: HubGame): string {
  const parts: string[] = [];
  const ml = mainLine(game, "h2h").filter((s) => s.selection !== "Draw");
  const fair = fairLine("h2h", mainLine(game, "h2h"));
  if (ml.length === 2) {
    const [a, b] = ml;
    const fav = a.best.decimal <= b.best.decimal ? a : b;
    const dog = fav === a ? b : a;
    const favIndex = mainLine(game, "h2h").indexOf(fav);
    const pct = fair ? ` The no-vig price gives them about a ${(fair.probabilities[favIndex] * 100).toFixed(0)}% chance to win.` : "";
    parts.push(
      `${fav.selection} are the moneyline favorite, best available at ${american(fav.best.decimal)}, with ${dog.selection} as high as ${american(dog.best.decimal)}.${pct}`,
    );
  }
  const spread = mainLine(game, "spreads");
  const favSpread = spread.find((s) => (s.point ?? 0) < 0);
  if (favSpread) parts.push(`The main spread is ${favSpread.selection} ${favSpread.point}.`);
  const total = mainLine(game, "totals");
  if (total[0]?.point != null) parts.push(`The total sits at ${total[0].point}.`);
  const books = new Set(Object.values(game.markets).flatMap((sides) => sides.flatMap((s) => Object.keys(s.books))));
  if (books.size > 0) parts.push(`Prices are compared across ${books.size} sportsbook${books.size === 1 ? "" : "s"}.`);
  return parts.join(" ");
}
