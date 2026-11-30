import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { FUTURES_MARKETS, getFuturesMarket, loadFuturesBoard } from "@/lib/futures/espn";
import { weekAgoPrices } from "@/lib/futures/store";
import { seasonLabel } from "@/lib/futures/labels";
import { FuturesTable } from "@/components/futures/FuturesTable";
import { PageHead } from "@/components/layout/PageHead";
import { BreadcrumbSchema, FaqSchema } from "@/components/layout/Schema";
import { H2, P } from "@/components/layout/Prose";

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return FUTURES_MARKETS.map((m) => ({ market: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ market: string }> }): Promise<Metadata> {
  const m = getFuturesMarket((await params).market);
  if (!m) return { title: "Not found", robots: { index: false } };
  return pageMetadata({
    title: `${m.label} Odds: Every Team's Price & Fair Chance to Win`,
    description: `Current ${m.label} futures odds for every team, the win chance each price implies, the fair chance with the sportsbook's margin removed, and how the odds moved this week.`,
    path: `/futures/${m.slug}`,
  });
}

const fmt = (a: number) => (a > 0 ? `+${a}` : `${a}`);

export default async function FuturesMarketPage({ params }: { params: Promise<{ market: string }> }) {
  const m = getFuturesMarket((await params).market);
  if (!m) notFound();
  const board = await loadFuturesBoard(m);
  const weekAgo = board ? await weekAgoPrices(board) : null;
  const fav = board?.rows[0];
  const faq = board && fav
    ? [
        {
          question: `Who is the favorite to win ${m.prize}?`,
          answer: `${fav.team} at ${fmt(fav.american)} on ${board.book}. That price implies a ${(fav.implied * 100).toFixed(1)}% chance, or about ${(fav.fair * 100).toFixed(1)}% once the book's margin is removed.`,
        },
        {
          question: `How do I read ${m.label} odds?`,
          answer: `+500 means a $100 bet wins $500 if the team wins it all. The implied chance is 100 / (500 + 100) = 16.7%. A minus price like -150 means you risk $150 to win $100.`,
        },
        {
          question: `Why do the chances add up to more than 100%?`,
          answer: `Every futures market carries a margin. The implied chances on this board add up to ${((1 + board.overround) * 100).toFixed(1)}%. The extra ${(board.overround * 100).toFixed(1)}% is the book's edge, which is why we also show a fair chance that adds up to exactly 100%.`,
        },
      ]
    : [];
  const others = FUTURES_MARKETS.filter((o) => o.slug !== m.slug);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-14 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <BreadcrumbSchema
        items={[
          { name: "Home", url: SITE_URL },
          { name: "Championship odds", url: `${SITE_URL}/futures` },
          { name: `${m.label} odds`, url: `${SITE_URL}/futures/${m.slug}` },
        ]}
      />
      {faq.length > 0 && <FaqSchema items={faq} />}
      <PageHead title={`${m.label} odds`} note={<Link href="/futures" className="hover:text-ink hover:underline">Championship odds</Link>}>
        {board && fav ? (
          <p>
            {seasonLabel(m, board.season)} season. {fav.team} lead at {fmt(fav.american)}, a {(fav.fair * 100).toFixed(1)}% fair chance. The book keeps a{" "}
            {(board.overround * 100).toFixed(1)}% margin across the whole market.
          </p>
        ) : (
          <p>This market isn&apos;t posted right now. It usually returns before the season starts.</p>
        )}
      </PageHead>

      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="flex flex-col gap-10 lg:col-span-8">
          {board && <FuturesTable board={board} weekAgo={weekAgo?.prices ?? null} />}
          {board && !weekAgo && (
            <p className="text-[15px] text-ink-dim">We save a copy of these prices each day; the weekly move appears once we have a few days of history.</p>
          )}
          <div className="flex max-w-[68ch] flex-col gap-4 text-[17px] leading-relaxed">
            <H2>What the columns mean</H2>
            <P>
              <strong>{board?.book ?? "DraftKings"}</strong> is the price to win {m.prize}. <strong>Implied</strong> is the chance that price
              suggests: for plus odds, 100 ÷ (odds + 100). <strong>Fair chance</strong> spreads the book&apos;s margin out evenly so the whole field adds
              up to 100%, which is a better read on what the market actually believes.
            </P>
            <H2>Questions</H2>
            {faq.map((f) => (
              <div key={f.question}>
                <h3 className="text-[19px] font-semibold">{f.question}</h3>
                <p className="mt-2">{f.answer}</p>
              </div>
            ))}
          </div>
        </div>
        <aside className="flex flex-col gap-10 lg:col-span-3 lg:col-start-10">
          <nav aria-label="Other championship markets">
            <h2 className="font-display text-[28px] leading-none font-bold tracking-tight uppercase">Other markets</h2>
            <ul className="mt-3 flex flex-col">
              {others.map((o) => (
                <li key={o.slug}>
                  <Link href={`/futures/${o.slug}`} className="block py-1.5 font-display text-[26px] leading-tight font-semibold tracking-tight uppercase hover:text-accent">
                    {o.label} →
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="font-display text-[28px] leading-none font-bold tracking-tight uppercase">Work the numbers</h2>
            <ul className="mt-3 flex flex-col gap-2 text-[17px]">
              <li><Link href="/no-vig-calculator" className="font-semibold text-accent hover:underline">No-vig calculator →</Link></li>
              <li><Link href="/implied-probability-calculator" className="font-semibold text-accent hover:underline">Implied probability →</Link></li>
              <li><Link href="/hedge-calculator" className="font-semibold text-accent hover:underline">Hedge a futures bet →</Link></li>
            </ul>
          </div>
        </aside>
      </div>

      <p className="max-w-[72ch] text-[15px] text-ink-dim">
        Prices are {board?.book ?? "DraftKings"} futures as published by ESPN and refresh about once an hour. Check the price at the sportsbook before you bet.
        21+. Informational only, not betting advice.
      </p>
    </div>
  );
}
