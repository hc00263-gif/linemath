import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { INDEX_LONG_TAIL } from "@/lib/sitePages";
import { getHubLeague } from "@/lib/hub/leagues";
import { parseHubTime } from "@/lib/hub/slugs";
import { getAllHubBoards, getHubBoard, isHubConfigured } from "@/lib/hub/store";
import { fairLine, findGame, gamePath, gameSlug, gameSummary, mainLine, teamPath, upcomingGames } from "@/lib/hub/games";
import { formatEt } from "@/lib/hub/format";
import { GameOdds, type GameMarket } from "@/components/odds/GameOdds";
import { Freshness, PriceDisclaimer } from "@/components/odds/Freshness";
import { BreadcrumbSchema, SportsEventSchema } from "@/components/layout/Schema";
import type { MarketKey } from "@/lib/hub/types";
import { getLineHistory } from "@/lib/hub/history";
import { LineMovement } from "@/components/odds/LineMovement";

export const revalidate = 300;
export const dynamicParams = true;

const MARKETS: { key: MarketKey; label: string }[] = [
  { key: "h2h", label: "Moneyline" },
  { key: "spreads", label: "Spread" },
  { key: "totals", label: "Total" },
];

/** Pre-render the games on the board at build time; anything newer renders on first request. */
export async function generateStaticParams() {
  if (!isHubConfigured()) return [];
  const boards = await getAllHubBoards();
  return boards.flatMap((b) => upcomingGames(b).map((g) => ({ league: b.league, game: gameSlug(g) })));
}

async function load(params: Promise<{ league: string; game: string }>) {
  const { league, game: slug } = await params;
  const info = getHubLeague(league);
  if (!info) return null;
  const board = await getHubBoard(info.slug);
  const game = board ? findGame(board, slug) : undefined;
  return board && game ? { info, board, game } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ league: string; game: string }> }): Promise<Metadata> {
  const data = await load(params);
  if (!data) return { title: "Game not found", robots: { index: false } };
  const { info, game } = data;
  const day = formatEt(game.start).replace(/,? \d{1,2}:\d{2} [AP]M ET$/, "");
  return pageMetadata({
    title: `${game.away} vs ${game.home} Odds & Line Movement (${day})`,
    description: `${game.away} vs ${game.home} odds compared across sportsbooks: best moneyline, spread and total prices, fair no-vig odds, and how the line has moved.`,
    path: gamePath(info.slug, game),
    noindex: !INDEX_LONG_TAIL,
  });
}

export default async function GamePage({ params }: { params: Promise<{ league: string; game: string }> }) {
  const data = await load(params);
  if (!data) notFound();
  const { info, board, game } = data;
  const path = gamePath(info.slug, game);
  const markets: GameMarket[] = MARKETS.map((m) => {
    const sides = mainLine(game, m.key);
    return { ...m, sides, fair: fairLine(m.key, sides) };
  }).filter((m) => m.sides.length > 0);
  const others = upcomingGames(board)
    .filter((g) => g.id !== game.id)
    .slice(0, 6);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40 [&>*]:max-w-[1040px]">
      <SportsEventSchema
        name={`${game.away} vs ${game.home}`}
        startDate={parseHubTime(game.start).toISOString()}
        home={game.home}
        away={game.away}
        sport={info.sport}
        url={`${SITE_URL}${path}`}
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", url: SITE_URL },
          { name: "Best Odds", url: `${SITE_URL}/best-odds` },
          { name: `${info.label} Odds`, url: `${SITE_URL}/best-odds/${info.slug}` },
          { name: `${game.away} vs ${game.home}`, url: `${SITE_URL}${path}` },
        ]}
      />

      <div className="flex flex-col gap-2">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-dim">
          <Link href="/best-odds" className="hover:text-ink">
            Best odds
          </Link>{" "}
          /{" "}
          <Link href={`/best-odds/${info.slug}`} className="hover:text-ink">
            {info.label}
          </Link>
        </nav>
        <h1 className="font-display text-[clamp(30px,4.4vw,72px)] leading-[0.92] font-extrabold tracking-[-0.02em] uppercase">
          {game.away} vs {game.home} odds
        </h1>
        <p className="text-[17px]">
          {info.label} · {formatEt(game.start)} · {game.away} at {game.home}
        </p>
      </div>

      <p className="max-w-[70ch] text-sm leading-relaxed">{gameSummary(game)}</p>

      <Freshness updated={board.updated} />
      <GameOdds markets={markets} game={{ league: info.slug, slug: gameSlug(game), path, matchup: `${game.away} vs ${game.home}` }} />

      <section aria-labelledby="movement-heading" className="flex flex-col gap-5">
        <h2 id="movement-heading" className="font-display text-[clamp(32px,3.6vw,52px)] leading-none font-extrabold tracking-tight uppercase">
          Line movement
        </h2>
        <LineMovement history={await getLineHistory(info.slug, gameSlug(game))} home={game.home} away={game.away} />
      </section>

      <section className="flex flex-col gap-3 rounded-lg bg-surface p-4 text-sm">
        <h2 className="font-semibold">Work the numbers</h2>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          <li>
            <Link className="text-accent hover:underline" href="/no-vig-calculator">
              No-vig calculator
            </Link>
          </li>
          <li>
            <Link className="text-accent hover:underline" href="/parlay-calculator">
              Parlay calculator
            </Link>
          </li>
          <li>
            <Link className="text-accent hover:underline" href="/hedge-calculator">
              Hedge calculator
            </Link>
          </li>
          <li>
            <Link className="text-accent hover:underline" href="/ev-calculator">
              EV calculator
            </Link>
          </li>
          <li>
            <Link className="text-accent hover:underline" href="/guides/how-to-read-point-spreads">
              How point spreads work
            </Link>
          </li>
        </ul>
        <p className="text-ink-dim">
          Team odds:{" "}
          <Link className="text-accent hover:underline" href={teamPath(info.slug, game.away)}>
            {game.away}
          </Link>{" "}
          ·{" "}
          <Link className="text-accent hover:underline" href={teamPath(info.slug, game.home)}>
            {game.home}
          </Link>
        </p>
      </section>

      {others.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">More {info.label} odds</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {others.map((g) => (
              <li key={g.id}>
                <Link href={gamePath(info.slug, g)} className="block rounded-lg bg-surface px-3 py-2 text-[15px] hover:bg-field">
                  {g.away} vs {g.home}
                  <span className="block tabular-nums text-[13px] text-ink-dim">{formatEt(g.start)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <PriceDisclaimer />
    </div>
  );
}
