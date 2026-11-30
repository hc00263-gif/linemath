import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { FUTURES_MARKETS, loadFuturesBoard } from "@/lib/futures/espn";
import { seasonLabel } from "@/lib/futures/labels";
import { FuturesTable } from "@/components/futures/FuturesTable";
import { PageHead } from "@/components/layout/PageHead";
import { BreadcrumbSchema } from "@/components/layout/Schema";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "Championship Odds: Super Bowl, NBA, Stanley Cup & World Series Futures",
  description:
    "Futures odds for the Super Bowl, NBA Finals, Stanley Cup, College Football Playoff and World Series, with each team's fair chance once the sportsbook's margin is removed.",
  path: "/futures",
});

export default async function FuturesIndex() {
  const boards = await Promise.all(FUTURES_MARKETS.map((m) => loadFuturesBoard(m)));
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-16 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <BreadcrumbSchema items={[{ name: "Home", url: SITE_URL }, { name: "Championship odds", url: `${SITE_URL}/futures` }]} />
      <PageHead title="Championship odds">
        <p>
          Who the sportsbooks think wins it all, and what each price really means. We take every team&apos;s price, turn it into a chance, then strip
          out the book&apos;s margin so the chances add up to 100%.
        </p>
      </PageHead>

      <div className="grid grid-cols-1 gap-x-8 gap-y-20 lg:grid-cols-2">
        {FUTURES_MARKETS.map((m, i) => {
          const board = boards[i];
          return (
            <section key={m.slug} aria-labelledby={`fut-${m.slug}`} data-reveal className="flex flex-col gap-5">
              <h2 id={`fut-${m.slug}`} className="font-display text-[clamp(32px,3.4vw,52px)] leading-none font-extrabold tracking-tight uppercase">
                <Link href={`/futures/${m.slug}`} className="hover:text-accent">
                  {m.label} odds
                </Link>
              </h2>
              {board ? (
                <>
                  <p className="text-[17px]">
                    {seasonLabel(m, board.season)} season. Favorite: <strong>{board.rows[0].team}</strong> at {board.rows[0].american > 0 ? "+" : ""}
                    {board.rows[0].american}, a {(board.rows[0].fair * 100).toFixed(1)}% fair chance.
                  </p>
                  <FuturesTable board={board} limit={6} />
                  <Link href={`/futures/${m.slug}`} className="text-[17px] font-semibold text-accent underline-offset-4 hover:underline">
                    All {board.rows.length} teams and the weekly move →
                  </Link>
                </>
              ) : (
                <p className="text-[17px]">This market isn&apos;t posted right now. It usually returns before the season starts.</p>
              )}
            </section>
          );
        })}
      </div>

      <p className="max-w-[72ch] text-[15px] text-ink-dim">
        Prices are DraftKings futures as published by ESPN and refresh about once an hour. Lines move, so check the price at the sportsbook
        before you bet. 21+. Informational only, not betting advice.
      </p>
    </div>
  );
}
