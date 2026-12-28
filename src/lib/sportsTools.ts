import { usingMockGames } from "@/lib/sports";

export interface SportsToolMeta {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  /** Shows placeholder games while usingMockGames() is true, so menus and lists leave it out. */
  demoGames?: boolean;
}

/** Single source of truth for sports-data tool routes/nav/homepage cards. */
const ALL_SPORTS_TOOLS: SportsToolMeta[] = [
  {
    slug: "prop-checker",
    title: "Player Prop Checker: NBA, NHL & NFL Hit Rates",
    shortTitle: "Prop Checker",
    description: "Free player prop checker: see how often an NBA, NHL or NFL player cleared a line over the last 5, 10 and all games, and the win rate your odds need.",
  },
  {
    slug: "best-odds",
    title: "Best Odds Today — Compare Lines Across Sportsbooks",
    shortTitle: "Best Odds",
    description: "Compare NFL, NBA, NHL, college football, UFC and soccer odds across sportsbooks: the best price on every side, plus an arbitrage finder and outlier lines.",
  },
  {
    slug: "props/nba",
    title: "Prop Hit Rates Today: NBA, NHL & NFL Cheat Sheets",
    shortTitle: "Prop Cheat Sheets",
    description: "Free daily hit rates for every posted NBA, NHL and NFL player prop, next to the win rate each price needs.",
  },
  {
    slug: "futures",
    title: "Championship Odds — Super Bowl, NBA, Stanley Cup & World Series",
    shortTitle: "Championship Odds",
    description: "Futures odds for every title race, with each team's fair chance once the sportsbook's margin is removed and how it moved this week.",
  },
  {
    slug: "daily",
    title: "The Daily Line — A Daily Betting Math Puzzle",
    shortTitle: "The Daily Line",
    description: "Five odds questions a day, the same for everyone. Keep your streak and share your score.",
  },
  {
    slug: "pickem",
    title: "Free Pick'em Contest — Pick Winners, Beat the Odds",
    shortTitle: "Pick'em Contest",
    description: "A free weekly contest: pick winners with just a nickname and start a private league with friends. Underdogs score more, exactly like the real line.",
  },
  {
    slug: "calendar",
    demoGames: true,
    title: "Sports Calendar — NBA, NFL, NHL, MLB & Tennis Majors",
    shortTitle: "Calendar",
    description: "Upcoming games across every major US league, plus all four tennis majors.",
  },
  {
    slug: "matches",
    demoGames: true,
    title: "Match Lookup",
    shortTitle: "Match Lookup",
    description: "Search upcoming and recent games across NBA, NFL, NHL, and MLB.",
  },
  {
    slug: "players",
    title: "Player Lookup",
    shortTitle: "Player Lookup",
    description: "Search players by name across NBA, NFL, NHL, and MLB.",
  },
  {
    slug: "news",
    title: "Sports News — NFL, NBA, NHL, Tennis, UFC & Soccer",
    shortTitle: "News",
    description: "Major breaking news across NFL, NBA, NHL, tennis majors, UFC, European soccer, and USA soccer.",
  },
];

export function getVisibleSportsTools(mockGames: boolean): SportsToolMeta[] {
  return ALL_SPORTS_TOOLS.filter((tool) => !(mockGames && tool.demoGames));
}

/** The tools to link to: menu, home page and structured data. */
export const SPORTS_TOOLS: SportsToolMeta[] = getVisibleSportsTools(usingMockGames());

/** Looks up any tool, hidden ones included, so their pages still work when opened directly. */
export function getSportsTool(slug: string): SportsToolMeta | undefined {
  return ALL_SPORTS_TOOLS.find((tool) => tool.slug === slug);
}
