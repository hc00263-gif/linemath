import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getGuide } from "@/lib/guides";
import { GuideLayout } from "@/components/layout/GuideLayout";
import { Formula, H2, P, UL } from "@/components/layout/Prose";

const guide = getGuide("what-is-a-round-robin-bet")!;
export const metadata: Metadata = pageMetadata({ title: guide.title, description: guide.description, path: `/guides/${guide.slug}` });

export default function Page() {
  return (
    <GuideLayout guide={guide}>
      <P>
        A round robin turns a list of picks into every parlay of a chosen size. Three picks &quot;by 2s&quot; makes three two-leg parlays: A+B, A+C and
        B+C. You can still get paid when one pick loses, which you cannot in a single parlay.
      </P>
      <H2>A concrete example</H2>
      <P>Three picks at -110, by 2s, $10 per parlay ($30 total). Each two-leg parlay pays about +264.</P>
      <Formula>{`all 3 win:  3 × $36.45 = $109.34 back  → +$79.34
2 of 3 win: 1 × $36.45 = $36.45 back   → +$6.45
1 or 0 win: nothing back                → −$30.00`}</Formula>
      <H2>How many bets is that?</H2>
      <UL>
        <li>4 picks by 2s = 6 parlays. By 3s = 4 parlays.</li>
        <li>5 picks by 2s = 10 parlays. By 3s = 10 parlays.</li>
        <li>6 picks by 2s = 15 parlays. Costs grow quickly, so check the total stake before you place it.</li>
      </UL>
      <P>
        A round robin doesn&apos;t change the edge on any parlay inside it. It spreads your money across more combinations, which lowers the
        variance compared with one big parlay but still pays the sportsbook&apos;s margin on every leg.
      </P>
    </GuideLayout>
  );
}
