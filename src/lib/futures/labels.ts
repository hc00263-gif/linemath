import type { FuturesMarketDef } from "./espn";

/** "2026" for single-year seasons; "2026–27" for NBA and NHL seasons that ESPN files under the end year. */
export function seasonLabel(market: FuturesMarketDef, season: number): string {
  return market.sport === "basketball" || market.sport === "hockey" ? `${season - 1}–${String(season).slice(2)}` : String(season);
}
