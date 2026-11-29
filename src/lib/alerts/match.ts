import { americanToDecimalSafe } from "./odds";
import { mainLine } from "@/lib/hub/games";
import { formatLine } from "@/lib/hub/format";
import type { HubGame, HubSide, MarketKey } from "@/lib/hub/types";

export const ALERT_MARKETS: MarketKey[] = ["h2h", "spreads", "totals"];

export interface AlertTarget {
  market: MarketKey;
  selection: string;
  /** Spread or total line; null for moneyline. */
  point: number | null;
}

export interface PriceAlert extends AlertTarget {
  id: string;
  league: string;
  gameId: string;
  gamePath: string;
  matchup: string;
  /** Target American price; the alert fires when the best price is this or better. */
  target: number;
  targetDecimal: number;
  created: string;
}

/** The side an alert watches, at exactly the line the user chose. */
export function findSide(game: HubGame, t: AlertTarget): HubSide | undefined {
  return (game.markets[t.market] ?? []).find((s) => s.selection === t.selection && (s.point ?? null) === (t.point ?? null));
}

/** Sides a user can set an alert on: the main moneyline, spread and total. */
export function alertableSides(game: HubGame): AlertTarget[] {
  return ALERT_MARKETS.flatMap((market) => mainLine(game, market).map((s) => ({ market, selection: s.selection, point: s.point ?? null })));
}

export function sideName(t: AlertTarget): string {
  if (t.market === "h2h") return `${t.selection} moneyline`;
  return `${t.selection} ${formatLine(t.point, t.market === "spreads")}`;
}

export function formatAmerican(a: number): string {
  return a > 0 ? `+${a}` : `${a}`;
}

/** True when the best price is at least as good as the target (a small tolerance absorbs rounding). */
export function isTriggered(bestDecimal: number, targetDecimal: number): boolean {
  return bestDecimal >= targetDecimal - 1e-9;
}

/** Validates a target American price; returns its decimal value or null. */
export function targetDecimal(american: number): number | null {
  if (!Number.isFinite(american) || !Number.isInteger(american)) return null;
  if (american > -100 && american < 100) return null;
  if (american < -10000 || american > 100000) return null;
  return americanToDecimalSafe(american);
}
