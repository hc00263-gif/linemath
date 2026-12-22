import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { PageHead } from "@/components/layout/PageHead";
import { H2, P } from "@/components/layout/Prose";
import { BreadcrumbSchema, FaqSchema } from "@/components/layout/Schema";
import { PropsNav } from "@/components/props/PropsNav";
import { SheetTable } from "@/components/props/SheetTable";
import { getSheet } from "@/lib/props/build";
import { MIN_GAMES } from "@/lib/props/sheet";
import { PROP_LEAGUES } from "@/lib/props/stats";
import { formatEt } from "@/lib/hub/format";

export const revalidate = 600;
export const dynamicParams = false;

const COVER = {
  nba: "points, rebounds, assists, threes, steals, blocks and combos",
  nhl: "shots on goal, points, assists and saves",
  nfl: "passing, rushing and receiving yards, receptions, carries and completions",
};

export function generateStaticParams() {
  return PROP_LEAGUES.map((l) => ({ league: l.slug }));
}

type Params = { params: Promise<{ league: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { league } = await params;
  const info = PROP_LEAGUES.find((l) => l.slug === league);
  if (!info) return {};
  return pageMetadata({
    title: `${info.label} Prop Hit Rates Today: Free Cheat Sheet`,
    description: `Free ${info.label} player prop cheat sheet: last 5, last 10 and season hit rates for every posted line, next to the win rate each price needs. No row hidden.`,
    path: `/props/${info.slug}`,
  });
}

export default async function SheetPage({ params }: Params) {
  const { league } = await params;
  const info = PROP_LEAGUES.find((l) => l.slug === league);
  if (!info) notFound();
  const sheet = await getSheet(info.slug);
  const now = new Date();
  const rows = (sheet?.rows ?? []).filter((r) => Date.parse(r.start) > now.getTime());
  const priced = rows.some((r) => r.over !== null);
  const faq = [
    { question: "What does the gap mean?", answer: "It is the season hit rate minus the win rate the price needs, in percentage points. A 60% hit rate at -110, which needs 52%, is a gap of +8." },
    { question: "Is a big gap a good bet?", answer: "Not on its own. The biggest gaps are often there because something changed: an injury, a new role or a tougher opponent the season average doesn't know about. We test the top 10 every day and publish the results." },
    { question: `Which ${info.label} props are listed?`, answer: `Every over/under DraftKings has posted for ${COVER[info.slug]}, for players with at least ${MIN_GAMES[info.slug]} games against that line this season.` },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <BreadcrumbSchema items={[{ name: "Home", url: SITE_URL }, { name: `${info.label} prop hit rates`, url: `${SITE_URL}/props/${info.slug}` }]} />
      <FaqSchema items={faq} />
      <PageHead title={`${info.label} prop hit rates`}>
        <p>
          Every posted line, how often the player cleared it, and what the price needs. Sorted by the gap between the two. All rows, free.
        </p>
      </PageHead>
      <PropsNav current={`/props/${info.slug}`} />

      {rows.length > 0 && sheet ? (
        <div className="flex max-w-[1180px] flex-col gap-3">
          <p className="text-[15px] text-ink-dim">
            {rows.length} lines from DraftKings, updated {formatEt(sheet.updated)}.{!priced && " Prices aren't published for these lines yet, so they're sorted by hit rate."} Tap a name for the full game log.
          </p>
          <SheetTable league={info.slug} rows={rows} />
        </div>
      ) : (
        <p className="max-w-[60ch] text-[19px] leading-snug">
          No {info.label} lines are up yet. DraftKings usually posts them on game day, and this page refreshes through the day. You can check any player now in the{" "}
          <Link href="/prop-checker" className="font-semibold text-accent underline-offset-4 hover:underline">
            prop checker
          </Link>
          .
        </p>
      )}

      <div className="flex max-w-[68ch] flex-col gap-4 text-[17px] leading-relaxed">
        <H2>Read this before you bet it</H2>
        <P>
          The sportsbook set these lines knowing the same game logs. A hit rate describes the past; it doesn&apos;t know who is injured or resting. So every
          day we take the ten biggest gaps on this sheet and grade them the next day, misses included. See{" "}
          <Link href="/props/record" className="font-semibold text-accent underline-offset-4 hover:underline">
            how they&apos;ve done
          </Link>
          .
        </P>
        {faq.map((f) => (
          <div key={f.question}>
            <h3 className="text-[19px] font-semibold">{f.question}</h3>
            <P>{f.answer}</P>
          </div>
        ))}
        <p className="text-[15px] text-ink-dim">
          Lines and game logs come from ESPN&apos;s public feed and can be late or missing, so check the price at your sportsbook. Informational only, not
          betting advice. 21+. Gambling problem? Call 1-800-GAMBLER.
        </p>
      </div>
    </div>
  );
}
