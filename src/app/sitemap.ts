import type { MetadataRoute } from "next";
import { CALCULATORS } from "@/lib/calculators";
import { GUIDES } from "@/lib/guides";
import { ALL_ODDS, oddsToSlug } from "@/lib/oddsPages";
import { SITE_URL } from "@/lib/seo";
import { HUB_LEAGUES } from "@/lib/hub/leagues";
import { getAllHubBoards, isHubConfigured } from "@/lib/hub/store";
import { gamePath, listTeams, teamPath, upcomingGames } from "@/lib/hub/games";
import { FUTURES_MARKETS } from "@/lib/futures/espn";

/** Game and team URLs come and go with the board, so the sitemap is regenerated hourly. */
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

/** Sports pages backed by demo data are deliberately noindex and therefore left out (/calendar, /matches). */
const SPORTS_INDEXABLE = ["/futures", "/daily", "/pickem", "/players", "/news", "/best-odds", "/best-odds/arbs", "/best-odds/outliers"];
const INFO_PAGES = ["/quiz", "/about", "/guides", "/odds", "/embed", "/responsible-gambling", "/advertising-disclosure", "/terms", "/privacy"];

/**
 * lastModified is omitted for static pages on purpose: stamping every URL with "now" on every build
 * teaches crawlers to ignore the field. Only the news feed, which genuinely changes, carries one.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entry = (path: string, extra: Partial<Entry> = {}): Entry => ({ url: `${SITE_URL}${path}`, ...extra });
  const boards = isHubConfigured() ? await getAllHubBoards() : [];
  const live = boards.map((b) => ({ league: b.league, games: upcomingGames(b) }));
  const gameEntries = live.flatMap(({ league, games }) => games.map((g) => entry(gamePath(league, g), { lastModified: new Date(), priority: 0.6 })));
  const teamEntries = live.flatMap(({ league, games }) =>
    listTeams({ league, updated: "", games }).map((t) => entry(teamPath(league, t.name), { lastModified: new Date(), priority: 0.6 })),
  );
  return [
    entry("", { priority: 1 }),
    ...CALCULATORS.map((c) => entry(`/${c.slug}`, { priority: 0.8 })),
    ...GUIDES.map((g) => entry(`/guides/${g.slug}`, { priority: 0.7 })),
    ...ALL_ODDS.map((o) => entry(`/odds/${oddsToSlug(o)}`, { priority: 0.5 })),
    ...SPORTS_INDEXABLE.map((p) =>
      p === "/news" || p.startsWith("/best-odds") || p === "/futures"
        ? entry(p, { lastModified: new Date(), priority: 0.8 })
        : entry(p, { priority: 0.5 }),
    ),
    ...FUTURES_MARKETS.map((m) => entry(`/futures/${m.slug}`, { lastModified: new Date(), priority: 0.7 })),
    ...HUB_LEAGUES.map((l) => entry(`/best-odds/${l.slug}`, { lastModified: new Date(), priority: 0.7 })),
    ...gameEntries,
    ...teamEntries,
    ...INFO_PAGES.map((p) => entry(p, { priority: 0.4 })),
  ];
}
