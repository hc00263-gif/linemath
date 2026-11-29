import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getGuide } from "@/lib/guides";
import { GuideLayout } from "@/components/layout/GuideLayout";
import { Formula, H2, P, UL } from "@/components/layout/Prose";

const guide = getGuide("how-to-use-bonus-bets")!;
export const metadata: Metadata = pageMetadata({ title: guide.title, description: guide.description, path: `/guides/${guide.slug}` });

export default function Page() {
  return (
    <GuideLayout guide={guide}>
      <P>
        A bonus bet (also called a free bet or site credit) pays only the profit when it wins. The stake is not returned. That makes a $100
        bonus bet worth less than $100 in cash, and it changes which odds you should use.
      </P>
      <H2>Use longer odds</H2>
      <P>
        Because you never get the stake back, the bonus bet is most valuable on an underdog. At -200 a $100 bonus bet profits only $50. At +300
        it profits $300.
      </P>
      <H2>Hedging to lock in cash</H2>
      <P>Put the $100 bonus bet on a +300 side and hedge the other side at -350 with real money:</P>
      <Formula>{`hedge stake = bonus profit / hedge decimal odds = $300 / 1.2857 = $233.33

bonus side wins: $300 − $233.33 = +$66.67
hedge side wins: $233.33 × 0.2857 = +$66.67`}</Formula>
      <P>
        You lock in $66.67 whichever side wins, a 67% conversion of the bonus. Typical conversions are 60-75%, and the best ones come from long
        odds on one side and a low-vig price on the other.
      </P>
      <UL>
        <li>Read the terms: some bonus bets expire quickly or have minimum odds.</li>
        <li>Promotions and bonus bets are a real source of value. Treat them as income rather than a reason to bet more.</li>
      </UL>
    </GuideLayout>
  );
}
