import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CALCULATORS } from "@/lib/calculators";
import { SPORTS_TOOLS } from "@/lib/sportsTools";
import { usingMockGames } from "@/lib/sports";
import { GUIDES } from "@/lib/guides";
import { PHOTOS, type Photo } from "@/lib/photos";
import { SITE_URL } from "@/lib/seo";
import { serializeJsonLd } from "@/components/layout/Schema";
import { BetTicket } from "@/components/home/BetTicket";
import { HomeBoard } from "@/components/home/HomeBoard";
import { getAllHubBoards, isHubConfigured } from "@/lib/hub/store";
import { selectTodayGames } from "@/lib/hub/today";
import { HUB_LEAGUES } from "@/lib/hub/leagues";
import { formatEt } from "@/lib/hub/format";

export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: "Free Betting Calculators: Odds, Parlay, Hedge & EV | LineMath" },
  description:
    "Free sports betting calculators for American odds: payout, parlay, hedge, bonus bet, no-vig, EV and Kelly, plus today's best odds at every sportsbook. No signup.",
  alternates: { canonical: "/" },
};

/** A verified, real readout for each tool: what goes in and what comes out. */
const READOUTS: Record<string, { input: string; output: string }> = {
  "odds-converter": { input: "−200", output: "1.50 decimal" },
  "betting-odds-calculator": { input: "$100 at −110", output: "wins $90.91" },
  "parlay-calculator": { input: "3 legs at −110", output: "+596" },
  "hedge-calculator": { input: "+300 against −150", output: "$60 locked" },
  "bonus-bet-calculator": { input: "$100 bonus bet", output: "62.5% as cash" },
  "fantasy-points-calculator": { input: "8 rec, 120 yd, 1 TD", output: "26.0 points" },
  "draft-pick-calculator": { input: "Slot 4, 3rd-round reversal", output: "4, 5, 9, 16" },
  "no-vig-calculator": { input: "−200 / +170", output: "−180 / +180 fair" },
  "vig-calculator": { input: "−110 / −110", output: "4.55% hold" },
  "ev-calculator": { input: "$100 at +120, 50%", output: "+$10.00" },
  "kelly-calculator": { input: "+150 at 45%", output: "8.33% of bankroll" },
  "arbitrage-calculator": { input: "+105 / −102", output: "+0.73% locked" },
  "round-robin-calculator": { input: "3 picks, 2-leg, $10", output: "+$79.34" },
  "teaser-calculator": { input: "2 teams at −120", output: "73.9% per leg" },
  "profit-boost-calculator": { input: "$100 at −110, +25%", output: "+$22.73 extra" },
  "implied-probability-calculator": { input: "+150", output: "40.00%" },
  "break-even-calculator": { input: "−110", output: "win 52.38%" },
  "spread-to-moneyline-calculator": { input: "NFL −7", output: "about −231" },
  "clv-calculator": { input: "+110, closed −110", output: "+5.00% CLV" },
  "bet-tracker": { input: "Bets saved on your device", output: "ROI and CLV" },
  "best-odds": { input: "NFL, NBA, NHL, NCAAF, UFC", output: "best price" },
  pickem: { input: "+200 underdog wins", output: "20 points" },
  "prop-checker": { input: "Any player, any line", output: "hit rate" },
  "props/nba": { input: "Every posted line today", output: "all rows free" },
  futures: { input: "Super Bowl, NBA, Stanley Cup", output: "fair chance" },
  daily: { input: "Five questions a day", output: "keep the streak" },
  calendar: { input: "NBA, NFL, NHL, MLB", output: "+ tennis majors" },
  matches: { input: "Any team", output: "next and last games" },
  players: { input: "NFL, Mahomes", output: "QB, Kansas City" },
  news: { input: "Six sports", output: "breaking alerts" },
};

const GROUPS: { title: string; slugs: string[] }[] = [
  {
    title: "Odds and payouts",
    slugs: ["odds-converter", "betting-odds-calculator", "parlay-calculator", "round-robin-calculator", "teaser-calculator", "implied-probability-calculator", "break-even-calculator", "spread-to-moneyline-calculator"],
  },
  {
    title: "Finding an edge",
    slugs: ["no-vig-calculator", "vig-calculator", "ev-calculator", "kelly-calculator", "clv-calculator", "arbitrage-calculator", "hedge-calculator", "bonus-bet-calculator", "profit-boost-calculator"],
  },
  { title: "Fantasy and tracking", slugs: ["fantasy-points-calculator", "draft-pick-calculator", "bet-tracker"] },
  { title: "Odds boards", slugs: ["prop-checker", "props/nba", "best-odds", "futures", "news"] },
  { title: "Play for free", slugs: ["daily", "pickem"] },
  { title: usingMockGames() ? "Players" : "Scores and players", slugs: ["calendar", "matches", "players"] },
];

const GUIDE_ROWS: { slug: string; photo: Photo; size: string; position?: string }[] = [
  { slug: "how-to-read-american-odds", photo: PHOTOS.coleman, size: "w-[240px] aspect-[4/5]" },
  { slug: "what-is-vig", photo: PHOTOS.mgm, size: "w-[320px] aspect-[3/2]" },
  { slug: "what-is-closing-line-value", photo: PHOTOS.peckinpaugh, size: "w-[200px] aspect-square" },
  { slug: "what-is-expected-value", photo: PHOTOS.georgetown, size: "w-[280px] aspect-[16/9]", position: "object-[50%_22%]" },
];

const frame = "mx-auto w-full max-w-[1440px] px-4 sm:px-8";

export default async function Home() {
  const tools = [...CALCULATORS, ...SPORTS_TOOLS];
  const bySlug = new Map(tools.map((t) => [t.slug, t]));
  const boards = isHubConfigured() ? await getAllHubBoards() : [];
  const today = selectTodayGames(boards);
  const newest = boards.map((b) => b.updated).sort().at(-1);

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "LineMath betting calculators",
    itemListElement: tools.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.shortTitle, url: `${SITE_URL}/${t.slug}` })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(itemList) }} />

      {/* Hero: the shouted headline, and a live ticket rising under it. */}
      <section className={`${frame} pt-10 pb-24 sm:pt-14`}>
        <h1 className="mx-auto text-center font-display text-[17vw] leading-[0.86] font-extrabold tracking-[-0.02em] uppercase sm:text-[clamp(88px,11.4vw,176px)]">
          <span className="mask-line">
            <span>Free betting</span>
          </span>
          <span className="mask-line">
            <span>calculators</span>
          </span>
        </h1>

        <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:mt-[-0.6vw] lg:grid-cols-12 lg:gap-8">
          <div className="after-mask lg:col-span-3 lg:pt-16">
            <p className="max-w-[34ch] text-[19px] leading-snug">
              Type any line and see exactly what it pays, plus the true odds and the win rate you need to break even. Twenty calculators, no signup.
            </p>
            <Link
              href="#calculators"
              className="press mt-6 inline-flex min-h-12 items-center rounded-full bg-accent px-6 text-[16px] font-semibold text-accent-ink transition-colors hover:bg-ink hover:text-ground"
            >
              See every calculator
            </Link>
          </div>

          <div className="ticket-rise flex justify-center lg:col-span-6">
            <div className="w-full max-w-[380px] bg-field p-2 sm:p-3">
              <BetTicket />
            </div>
          </div>

          <div className="after-mask grid grid-cols-3 gap-4 lg:col-span-3 lg:grid-cols-1 lg:gap-6 lg:pt-16 lg:text-right">
            <div className="flex flex-col">
              <p className="font-display text-5xl font-bold tracking-tight">{CALCULATORS.length}</p>
              <p className="text-[15px] text-ink-dim">Calculators</p>
            </div>
            <div className="flex flex-col">
              <p className="font-display text-5xl font-bold tracking-tight">{HUB_LEAGUES.length}</p>
              <p className="text-[15px] text-ink-dim">Leagues on the odds board</p>
            </div>
            <div className="flex flex-col">
              <p className="font-display text-5xl font-bold tracking-tight">$0</p>
              <p className="text-[15px] text-ink-dim">to use, no signup</p>
            </div>
          </div>
        </div>
      </section>

      {today.length > 0 && (
        <section id="today" aria-labelledby="board-heading" className={`${frame} pb-32 sm:pb-44`} data-reveal>
          <HomeBoard leagues={today} updatedLabel={newest ? `Prices as of ${formatEt(newest.endsWith("Z") ? newest : `${newest}Z`)}` : ""} />
          <p className="mt-5 max-w-[72ch] text-[15px] leading-relaxed text-ink-dim">
            Prices come from public odds feeds a few times a day, so lines move faster than this page. Confirm the price at the sportsbook before you
            bet. 21+. Informational only, not betting advice.
          </p>
        </section>
      )}

      {/* Worked figures on stepped tiles. */}
      <section aria-labelledby="figures-heading" className={`${frame} pb-32 sm:pb-44`}>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-12">
          <div data-reveal className="col-span-2 flex min-h-[56vw] flex-col justify-between bg-accent p-7 text-accent-ink lg:col-span-6 lg:min-h-[70vh]">
            <p className="font-display text-[15vw] leading-none font-bold tracking-tight tabular-nums lg:text-[clamp(56px,5.4vw,92px)]">$695.79</p>
            <p className="max-w-[30ch] text-[17px]">What a $100, three-leg parlay pays when every leg is −110. Most of that is the book&apos;s margin compounding.</p>
          </div>
          <div className="relative lg:col-span-3">
            <h2 id="figures-heading" className="mb-4 font-display text-[26px] leading-none font-bold tracking-tight uppercase lg:absolute lg:top-0 lg:left-0 lg:mb-0 lg:text-4xl">
              Exact to the cent
            </h2>
            <div data-reveal className="mt-8 flex min-h-[44vw] flex-col justify-between bg-ink p-6 text-ground lg:mt-[14vh] lg:min-h-[44vh]">
              <p className="font-display text-[11vw] leading-none font-bold tracking-tight tabular-nums lg:text-[clamp(48px,4.4vw,76px)]">$60.00</p>
              <p className="text-[16px]">Locked in either way by hedging a $100 bet at +300 with the other side at −150.</p>
            </div>
          </div>
          <div data-reveal className="mt-8 flex min-h-[44vw] flex-col justify-between bg-field p-6 lg:col-span-3 lg:mt-[26vh] lg:min-h-[34vh]">
            <p className="font-display text-[11vw] leading-none font-bold tracking-tight tabular-nums lg:text-[clamp(48px,4.4vw,76px)]">62.5%</p>
            <p className="text-[16px]">Of a $100 bonus bet turned into real cash by playing it at +200.</p>
          </div>
        </div>
      </section>

      {/* A full-bleed rest: the room the numbers come from. */}
      <figure className="relative h-[62svh] overflow-hidden bg-ink sm:h-[78svh]">
        <Image src={PHOTOS.wynn.src} alt={PHOTOS.wynn.alt} fill sizes="100vw" className="drift object-cover" />
        <figcaption className="absolute right-4 bottom-4 left-4 bg-ink sm:left-auto px-3 py-1.5 text-[14px] text-ground sm:right-8 sm:bottom-8">
          The Wynn Las Vegas sportsbook, 2010. Every number on those boards is a price you can check here.
        </figcaption>
      </figure>

      {/* The whole toolkit, set like a line board: one size, fixed columns. */}
      <section id="calculators" aria-labelledby="calculators-heading" className="scroll-mt-16 bg-ink py-24 text-ground sm:py-36">
        <div className={frame}>
          <h2 id="calculators-heading" className="font-display text-[clamp(44px,6vw,96px)] leading-[0.9] font-extrabold tracking-tight uppercase">
            Every calculator
          </h2>
          {GROUPS.filter((group) => group.slugs.some((slug) => bySlug.has(slug))).map((group) => (
            <div key={group.title} data-reveal>
              <h3 className="sticky top-0 z-10 mt-16 mb-4 bg-ink py-2 font-display text-[clamp(22px,2.1vw,30px)] font-bold tracking-tight text-accent-on-ink uppercase sm:top-[64px]">
                {group.title}
              </h3>
              <ul>
                {group.slugs.map((slug) => {
                  const tool = bySlug.get(slug);
                  const r = READOUTS[slug];
                  if (!tool) return null;
                  return (
                    <li key={slug}>
                      <Link
                        href={`/${slug}`}
                        className="group grid grid-cols-[1fr_auto] gap-x-4 py-2.5 sm:grid-cols-12 sm:items-baseline sm:py-1.5"
                      >
                        <span className="col-start-1 row-start-1 font-display text-[24px] leading-tight font-semibold tracking-tight uppercase group-hover:text-accent-on-ink sm:col-span-4 sm:col-start-auto sm:row-start-auto sm:text-[clamp(20px,2.1vw,30px)]">
                          {tool.shortTitle}
                        </span>
                        <span className="col-span-2 row-start-2 text-[15px] text-ground/75 sm:col-span-4 sm:row-start-auto sm:text-[clamp(16px,1.4vw,20px)]">
                          {r?.input}
                        </span>
                        <span className="col-start-2 row-start-1 self-center text-right text-[15px] font-semibold tabular-nums sm:col-span-3 sm:col-start-auto sm:self-auto sm:row-start-auto sm:text-left sm:text-[clamp(16px,1.4vw,20px)]">
                          {r?.output}
                        </span>
                        <span aria-hidden="true" className="hidden text-right text-[clamp(20px,2.1vw,30px)] transition-transform group-hover:translate-x-1 sm:col-span-1 sm:block">
                          →
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Guides: rows on one axis, each with a photograph at the margin. */}
      <section aria-labelledby="guides-heading" className={`${frame} py-28 sm:py-44`}>
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 lg:col-start-5">
            <h2 id="guides-heading" data-reveal className="font-display text-[11vw] leading-[0.92] font-extrabold tracking-tight uppercase sm:text-[clamp(40px,5vw,80px)]">
              <span className="block">Know why the</span>
              <span className="block">numbers work</span>
            </h2>
            <p className="mt-6 max-w-[46ch] text-[19px] leading-snug">
              Thirteen plain-English guides to odds, vig, parlays and edge, each with the formula and a calculator to try it on.
            </p>
          </div>
        </div>

        <ol className="mt-20 flex flex-col gap-24 sm:mt-28 sm:gap-28">
          {GUIDE_ROWS.map(({ slug, photo, size, position }, i) => {
            const guide = GUIDES.find((g) => g.slug === slug);
            if (!guide) return null;
            return (
              <li key={slug} data-reveal className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
                <div className="lg:col-span-5 lg:col-start-5">
                  <h3 className="font-display text-[30px] leading-[0.95] font-bold tracking-tight uppercase sm:text-[clamp(28px,3vw,48px)]">
                    <Link href={`/guides/${slug}`} className="hover:text-accent">
                      {guide.title}
                    </Link>
                  </h3>
                  <p className="mt-4 max-w-[38ch] text-[17px] leading-relaxed">{guide.description}</p>
                  <Link href={`/guides/${slug}`} className="mt-4 inline-block text-[16px] font-semibold text-accent underline-offset-4 hover:underline">
                    Read the guide →
                  </Link>
                </div>
                <div className={`lg:col-span-3 lg:col-start-10 lg:flex ${i % 2 ? "lg:justify-start" : "lg:justify-end"}`}>
                  <div className={`relative max-w-full overflow-hidden bg-field ${size} ${i % 3 === 1 ? "ml-auto lg:ml-0" : ""}`}>
                    <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 320px, 80vw" className={`scale-[1.14] object-cover ${position ?? ""}`} />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-24 lg:grid lg:grid-cols-12">
          <Link href="/guides" className="font-display text-[32px] font-bold tracking-tight uppercase underline-offset-8 hover:text-accent hover:underline lg:col-span-6 lg:col-start-5">
            All thirteen guides →
          </Link>
        </div>
      </section>

      {/* One word is the button. */}
      <Link
        href="/prop-checker"
        className="group relative block min-h-[46svh] overflow-hidden bg-accent text-accent-ink transition-colors duration-0 hover:bg-ink hover:text-ground focus-visible:bg-ink focus-visible:text-ground sm:min-h-[60svh]"
      >
        <span className={`${frame} relative flex min-h-[46svh] flex-col justify-between pt-6 pb-6 sm:min-h-[60svh] sm:pt-8`}>
          <span className="flex items-start justify-between gap-6">
            <span className="max-w-[36ch] text-[17px] leading-snug sm:text-[20px]">
              <strong className="font-semibold">The free prop checker.</strong> Pick a player and a line. See how often they cleared it, and what your price needs.
            </span>
            <svg aria-hidden="true" viewBox="0 0 48 48" className="h-8 w-8 shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 sm:h-12 sm:w-12">
              <path d="M12 36L36 12M16 12h20v20" fill="none" stroke="currentColor" strokeWidth="3.5" />
            </svg>
          </span>
          <span className="block font-display text-[25vw] leading-[0.78] font-black tracking-[-0.03em] uppercase sm:text-[clamp(120px,24.5vw,380px)]">Check it</span>
        </span>
      </Link>
    </>
  );
}
