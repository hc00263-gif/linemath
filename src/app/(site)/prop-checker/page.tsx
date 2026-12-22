import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { getSportsTool } from "@/lib/sportsTools";
import { PageHead } from "@/components/layout/PageHead";
import { H2, P, UL } from "@/components/layout/Prose";
import { BreadcrumbSchema, FaqSchema, WebApplicationSchema } from "@/components/layout/Schema";
import { PropsNav } from "@/components/props/PropsNav";
import { PropChecker } from "@/components/props/PropChecker";

const meta = getSportsTool("prop-checker")!;

export const metadata: Metadata = pageMetadata({ title: meta.title, description: meta.description, path: "/prop-checker" });

const faq = [
  {
    question: "What is a prop hit rate?",
    answer: "It is how often a player finished over (or under) a line in past games. If a player beat 22.5 points in 7 of the last 10 games, the over hit at 70%.",
  },
  {
    question: "Does a 70% hit rate mean the bet wins 70% of the time?",
    answer: "No. Ten games is a small sample: 7 of 10 is consistent with a true rate anywhere from about 40% to 89%. The sportsbook has the same game log, and minutes, opponents and injuries change.",
  },
  {
    question: "What hit rate do I need to break even on a prop?",
    answer: "Divide 1 by the decimal odds. At -110 you need 52.4%, at -130 you need 56.5%, and at +120 you need 45.5%.",
  },
  {
    question: "Which leagues and stats are covered?",
    answer: "NBA points, rebounds, assists, threes, steals, blocks and combos; NHL shots on goal, points, assists, goals and saves; and NFL passing, rushing and receiving stats.",
  },
];

export default function PropCheckerPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-12 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <WebApplicationSchema name={meta.title} description={meta.description} url={`${SITE_URL}/prop-checker`} />
      <FaqSchema items={faq} />
      <BreadcrumbSchema items={[{ name: "Home", url: SITE_URL }, { name: "Prop checker", url: `${SITE_URL}/prop-checker` }]} />
      <PageHead title="Player prop checker">
        <p>Pick an NBA, NHL or NFL player and a line. See how often they cleared it this season, and the win rate your price needs.</p>
      </PageHead>
      <PropsNav current="/prop-checker" />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="flex flex-col gap-12 lg:col-span-8">
          <div className="bg-field p-2 sm:p-3">
            <div data-ui className="min-h-[320px] bg-surface p-5 sm:p-7">
              <PropChecker />
            </div>
          </div>
          <div className="flex max-w-[68ch] flex-col gap-4 text-[17px] leading-relaxed">
            <H2>How to use it</H2>
            <UL>
              <li>Start with the price, not the streak. The break-even rate tells you what the bet has to do.</li>
              <li>Compare the season rate with the last 10. A big gap usually means the player&apos;s role changed.</li>
              <li>Change the line to match your sportsbook. Half a point can move the hit rate a lot.</li>
              <li>Look at the range, not just the percentage. If your break-even rate sits inside it, the game log hasn&apos;t found you an edge.</li>
            </UL>
            <H2>Questions</H2>
            {faq.map((f) => (
              <div key={f.question}>
                <h3 className="text-[19px] font-semibold">{f.question}</h3>
                <P>{f.answer}</P>
              </div>
            ))}
            <p className="text-[15px] text-ink-dim">
              Game logs and DraftKings lines come from ESPN&apos;s public feed and can be late or missing. Past results don&apos;t predict the next game.
              Informational only, not betting advice. 21+. Gambling problem? Call 1-800-GAMBLER.
            </p>
          </div>
        </div>
        <aside className="lg:col-span-3 lg:col-start-10">
          <h2 className="font-display text-[28px] leading-none font-bold tracking-tight uppercase">Use it with</h2>
          <ul className="mt-3 flex flex-col">
            {[
              ["/bet-tracker", "Bet tracker"],
              ["/break-even-calculator", "Break-even"],
              ["/no-vig-calculator", "No-vig"],
              ["/ev-calculator", "EV"],
              ["/parlay-calculator", "Parlay"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="block py-1.5 font-display text-[26px] leading-tight font-semibold tracking-tight uppercase hover:text-accent">
                  {label} →
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
