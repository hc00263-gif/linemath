import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getGuide } from "@/lib/guides";
import { GuideLayout } from "@/components/layout/GuideLayout";
import { Formula, H2, P, UL } from "@/components/layout/Prose";

const guide = getGuide("what-is-arbitrage-betting")!;
export const metadata: Metadata = pageMetadata({ title: guide.title, description: guide.description, path: `/guides/${guide.slug}` });

export default function Page() {
  return (
    <GuideLayout guide={guide}>
      <P>
        An arbitrage, or arb, happens when two sportsbooks disagree enough that you can bet every outcome and profit whatever happens. It shows up
        when the implied probabilities of the best prices add up to less than 100%.
      </P>
      <H2>A concrete example</H2>
      <P>Book A has a team at +110 (2.10) and book B has the other side at -102 (1.980).</P>
      <Formula>{`implied total = 1/2.10 + 1/1.980 = 0.476 + 0.505 = 0.981  (under 1, so it's an arb)

stake on A = $1,000 × 0.476 / 0.981 = $485.30
stake on B = $1,000 × 0.505 / 0.981 = $514.70
either side wins: about $1,019 back on $1,000, a 1.9% profit`}</Formula>
      <H2>The practical risks</H2>
      <UL>
        <li>Arbs are usually small (1-3%) and disappear quickly. A line can move before you place the second bet.</li>
        <li>Books can void a bet placed on an obvious error and may limit accounts that only bet arbs.</li>
        <li>Check limits and rules: one book might settle a game differently (overtime, retirements, postponements).</li>
      </UL>
      <P>
        LineMath&apos;s arbitrage finder lists arbs on the odds board, and the arbitrage calculator splits your stake for an equal payout.
      </P>
    </GuideLayout>
  );
}
