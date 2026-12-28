/**
 * Search titles and descriptions for the championship odds pages. The root layout adds " | LineMath" to each
 * title; metadata.test.ts keeps both short enough that search results don't cut them off.
 */
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import type { FuturesMarketDef } from "@/lib/futures/espn";

export function futuresIndexMetadata(): Metadata {
  return pageMetadata({
    title: "Championship Odds: Futures Prices & Fair Chances",
    description:
      "Super Bowl, NBA Finals, Stanley Cup, College Football Playoff, and World Series odds: team prices and fair chances once the book's margin is removed.",
    path: "/futures",
  });
}

/** Keyed by market slug. */
const MARKET_TEXT: Record<string, { title: string; description: string }> = {
  "super-bowl": {
    title: "Super Bowl Odds: Team Prices & Fair Win Chances",
    description:
      "Super Bowl odds with each listed NFL team's price, the fair chance once the sportsbook's margin is removed, and how the odds moved this week.",
  },
  "nba-championship": {
    title: "NBA Championship Odds: Prices & Fair Chances",
    description:
      "NBA Finals futures showing each listed team's price, the fair win chance with the sportsbook's margin removed, and how the odds moved this week.",
  },
  "stanley-cup": {
    title: "Stanley Cup Odds: Team Prices & Fair Chances",
    description:
      "Stanley Cup futures: each listed NHL team's price, the fair chance once the sportsbook's margin is removed, and how the odds moved over the past week.",
  },
  "college-football-playoff": {
    title: "College Football Playoff Odds: Fair Win Chances",
    description:
      "College Football Playoff title odds: each listed team's price, the fair chance without the sportsbook's margin, and how the odds moved this week.",
  },
  "world-series": {
    title: "World Series Odds: Team Prices & Fair Chances",
    description:
      "World Series futures for listed MLB teams, showing each price, the fair chance with the sportsbook's margin removed, and how the odds moved this week.",
  },
};

export function futuresMarketMetadata(market: FuturesMarketDef): Metadata {
  return pageMetadata({ ...MARKET_TEXT[market.slug], path: `/futures/${market.slug}` });
}
