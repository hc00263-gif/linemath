import { oddsFromDecimal, type OddsFormat } from "./odds/convert";
import { formatAmerican } from "./odds/format";
import { parsePositive, tryParseOdds } from "./odds/tryParse";
import type { OgCard } from "./og";

/** Calculators whose shared links preview as a result card. */
export const RESULT_CARD_TOOLS = ["parlay-calculator", "betting-odds-calculator"] as const;
export type ResultCardTool = (typeof RESULT_CARD_TOOLS)[number];

export function isResultCardTool(tool: string): tool is ResultCardTool {
  return (RESULT_CARD_TOOLS as readonly string[]).includes(tool);
}

const FORMATS: OddsFormat[] = ["american", "decimal", "fractional", "implied"];
const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const MAX_STAKE = 1_000_000;

/**
 * The result card for a shared calculator link. Every number is recomputed from the parsed inputs and
 * every word is fixed text, so a crafted link can't put arbitrary text on a LineMath-branded image.
 */
export function resultCard(tool: ResultCardTool, params: URLSearchParams): OgCard | null {
  const fmtRaw = params.get("fmt") ?? "american";
  const format = (FORMATS as string[]).includes(fmtRaw) ? (fmtRaw as OddsFormat) : "american";
  const stake = parsePositive(params.get("stake") ?? "");
  if (stake != null && stake > MAX_STAKE) return null;

  if (tool === "parlay-calculator") {
    const raw = (params.get("legs") ?? "").split(",").slice(0, 12);
    const pushes = (params.get("push") ?? "").split(",");
    const legs = raw.map((v) => tryParseOdds(v, format));
    if (legs.length < 2 || legs.some((l) => l == null)) return null;
    const live = legs.filter((_, i) => pushes[i] !== "1") as NonNullable<(typeof legs)[number]>[];
    if (live.length === 0) return null;
    const decimal = live.reduce((p, l) => p * l.decimal, 1);
    const combined = oddsFromDecimal(decimal);
    const prices = live.map((l) => formatAmerican(l.american)).join(", ");
    return {
      kicker: "Parlay calculator",
      title: `${live.length}-leg parlay`,
      stat: formatAmerican(combined.american),
      statLabel: `${combined.implied.toFixed(1)}% implied`,
      subtitle: `${stake ? `${money(stake)} pays ${money(stake * decimal)}. ` : ""}Legs: ${prices}.`,
    };
  }

  const odds = tryParseOdds(params.get("odds") ?? "", format);
  if (!odds) return null;
  return {
    kicker: "Betting odds calculator",
    title: `Bet at ${formatAmerican(odds.american)}`,
    stat: stake ? money(stake * odds.decimal) : formatAmerican(odds.american),
    statLabel: stake ? `total payout on ${money(stake)}` : `${odds.implied.toFixed(1)}% implied`,
    subtitle: stake ? `Profit ${money(stake * (odds.decimal - 1))} · ${odds.implied.toFixed(1)}% implied win probability.` : undefined,
  };
}
