import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getGuide } from "@/lib/guides";
import { GuideLayout } from "@/components/layout/GuideLayout";
import { Formula, H2, P, UL } from "@/components/layout/Prose";

const guide = getGuide("what-is-hedging")!;
export const metadata: Metadata = pageMetadata({ title: guide.title, description: guide.description, path: `/guides/${guide.slug}` });

export default function Page() {
  return (
    <GuideLayout guide={guide}>
      <P>
        Hedging means betting against your own position to guarantee a result. It is most common when a futures bet or the last leg of a parlay
        is still alive and the payout is large enough that you would rather lock in some profit than risk it all on one game.
      </P>
      <H2>A concrete example</H2>
      <P>
        You bet $100 on a team to win the title at +1000. They reach the final, where their opponent is -150. Bet enough on the opponent and
        you profit the same amount whoever wins:
      </P>
      <Formula>{`hedge stake = potential payout / hedge decimal odds
            = $1,100 / 1.667 = $660

your team wins:  $1,100 − $100 − $660 = +$340
opponent wins:   $1,100 − $660 − $100 = +$340`}</Formula>
      <H2>When hedging makes sense</H2>
      <P>
        A hedge always costs a little expected value because you pay the vig on the second bet. It is worth it when the swing matters to you more
        than the small cost: a life-changing futures ticket, or a payout far larger than your normal stake.
      </P>
      <UL>
        <li>Shop for the best price on the hedge side. Every point of juice you save is profit you keep.</li>
        <li>You don&apos;t have to hedge fully. A partial hedge keeps more upside on your original bet while still reducing the risk.</li>
        <li>Live hedges move fast. Run the numbers before the game so you know the stake you want.</li>
      </UL>
    </GuideLayout>
  );
}
