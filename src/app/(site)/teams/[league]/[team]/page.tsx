import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { INDEX_LONG_TAIL } from "@/lib/sitePages";
import { getHubLeague } from "@/lib/hub/leagues";
import { getAllHubBoards, getHubBoard, isHubConfigured } from "@/lib/hub/store";
import { findTeam, gamePath, gamesForTeam, listTeams, mainLine, upcomingGames } from "@/lib/hub/games";
import { formatEt, formatPrice } from "@/lib/hub/format";
import { bookLabel } from "@/lib/hub/leagues";
import { Freshness, PriceDisclaimer } from "@/components/odds/Freshness";
import { BreadcrumbSchema } from "@/components/layout/Schema";

export const revalidate = 600;
export const dynamicParams = true;

export async function generateStaticParams() {
  if (!isHubConfigured()) return [];
  const boards = await getAllHubBoards();
  return boards.flatMap((b) => listTeams({ ...b, games: upcomingGames(b) }).map((t) => ({ league: b.league, team: t.slug })));
}

async function load(params: Promise<{ league: string; team: string }>) {
  const { league, team: slug } = await params;
  const info = getHubLeague(league);
  if (!info) return null;
  const board = await getHubBoard(info.slug);
  if (!board) return null;
  const games = upcomingGames(board);
  const team = findTeam({ ...board, games }, slug);
  return team ? { info, board, team, games: gamesForTeam(games, team.name) } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ league: string; team: string }> }): Promise<Metadata> {
  const data = await load(params);
  if (!data) return { title: "Team not found", robots: { index: false } };
  const { info, team } = data;
  return pageMetadata({
    title: `${team.name} Odds — Moneyline, Spread & Total Across Sportsbooks`,
    description: `Best available ${team.name} odds for every upcoming ${info.label} game, compared across sportsbooks, with links to the full line for each matchup.`,
    path: `/teams/${info.slug}/${team.slug}`,
    noindex: !INDEX_LONG_TAIL,
  });
}

export default async function TeamPage({ params }: { params: Promise<{ league: string; team: string }> }) {
  const data = await load(params);
  if (!data) notFound();
  const { info, board, team, games } = data;
  const path = `/teams/${info.slug}/${team.slug}`;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40 [&>*]:max-w-[1040px]">
      <BreadcrumbSchema
        items={[
          { name: "Home", url: SITE_URL },
          { name: `${info.label} Odds`, url: `${SITE_URL}/best-odds/${info.slug}` },
          { name: `${team.name} Odds`, url: `${SITE_URL}${path}` },
        ]}
      />
      <div className="flex flex-col gap-2">
        <Link href={`/best-odds/${info.slug}`} className="text-sm text-ink-dim hover:text-ink">
          ← {info.label} odds
        </Link>
        <h1 className="max-w-[18ch] font-display text-[clamp(44px,6.2vw,100px)] leading-[0.88] font-extrabold tracking-[-0.02em] uppercase">{team.name} odds</h1>
        <p className="max-w-[60ch] text-[17px] leading-relaxed">
          The best price on {team.name} for every upcoming game on the board, across every sportsbook we track. Tap a game for the
          spread, total, fair no-vig odds and every book&apos;s price.
        </p>
      </div>

      <Freshness updated={board.updated} />

      <ul className="flex flex-col gap-3">
        {games.map((g) => {
          const ml = mainLine(g, "h2h").find((s) => s.selection === team.name);
          const spread = mainLine(g, "spreads").find((s) => s.selection === team.name);
          const opponent = g.home === team.name ? g.away : g.home;
          return (
            <li key={g.id}>
              <Link href={gamePath(info.slug, g)} className="block rounded-lg bg-surface p-4 transition-colors hover:bg-fill">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold">
                    {g.home === team.name ? "vs" : "at"} {opponent}
                  </span>
                  <span className="tabular-nums text-[13px] text-ink-dim">{formatEt(g.start)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 tabular-nums text-sm">
                  {ml && (
                    <span>
                      ML <span className="font-semibold text-accent">{formatPrice(ml.best.decimal, "american")}</span>{" "}
                      <span className="font-sans text-[13px] text-ink-dim">{bookLabel(ml.best.book)}</span>
                    </span>
                  )}
                  {spread && spread.point != null && (
                    <span>
                      {spread.point > 0 ? `+${spread.point}` : spread.point}{" "}
                      <span className="font-semibold text-accent">{formatPrice(spread.best.decimal, "american")}</span>{" "}
                      <span className="font-sans text-[13px] text-ink-dim">{bookLabel(spread.best.book)}</span>
                    </span>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <PriceDisclaimer />
    </div>
  );
}
