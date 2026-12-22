import { CALCULATORS } from "./calculators";
import { GUIDES } from "./guides";
import { FUTURES_MARKETS } from "./futures/espn";

/**
 * The pages we ask search engines to index. Deliberately short: in December 2026 Google had crawled almost
 * none of 355 URLs, so a new site's limited crawl goes to its strongest pages. The long tail (single-odds,
 * game and team pages) stays usable and linked but is marked noindex until INDEX_LONG_TAIL is switched on.
 */
export const INDEX_LONG_TAIL = false;

/** Leagues with a full board most days. */
const INDEXED_LEAGUES = ["nfl", "nba", "nhl", "ncaaf"];
export const isIndexedLeague = (slug: string) => INDEX_LONG_TAIL || INDEXED_LEAGUES.includes(slug);

/** Pages whose content changes every day. */
export const DAILY_PAGES = ["/props/nba", "/props/nhl", "/best-odds", ...INDEXED_LEAGUES.map((l) => `/best-odds/${l}`), "/futures", ...FUTURES_MARKETS.map((m) => `/futures/${m.slug}`)];

const PROPS = ["/props/nba", "/props/nhl", "/props/nfl", "/props/nfl-defense-vs-position", "/props/record"];
const TOOLS = ["/prop-checker", ...CALCULATORS.map((c) => `/${c.slug}`)];
const READING = ["/guides", ...GUIDES.map((g) => `/guides/${g.slug}`), "/odds", "/quiz", "/about"];

export const CORE_PAGES = [...new Set(["", ...TOOLS, ...PROPS, ...DAILY_PAGES, ...READING])];
