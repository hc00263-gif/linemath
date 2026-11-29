import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getGuide } from "@/lib/guides";
import { GuideLayout } from "@/components/layout/GuideLayout";
import { Formula, H2, P, UL } from "@/components/layout/Prose";

const guide = getGuide("how-teasers-work")!;
export const metadata: Metadata = pageMetadata({ title: guide.title, description: guide.description, path: `/guides/${guide.slug}` });

export default function Page() {
  return (
    <GuideLayout guide={guide}>
      <P>
        A teaser is a parlay of point spreads or totals where every line is moved in your favor by a set number of points, usually 6 in football
        or 4 in basketball. In exchange the payout is much lower than a normal parlay.
      </P>
      <H2>How the line moves</H2>
      <UL>
        <li>A favorite at -7.5 becomes -1.5 in a 6-point teaser.</li>
        <li>An underdog at +2.5 becomes +8.5.</li>
        <li>A total of 44.5 becomes Over 38.5 or Under 50.5.</li>
      </UL>
      <H2>The break-even math</H2>
      <P>
        A two-team, 6-point teaser is often priced at -120. Both legs must win, so each leg needs to win far more often than a normal spread bet:
      </P>
      <Formula>{`break-even for the ticket = 1 / 1.833 = 54.5%
break-even per leg        = √0.545 = 73.9%`}</Formula>
      <P>
        Most teased legs do not win 74% of the time, which is why teasers are usually a poor bet. The exception is in the NFL, where many games
        finish within 3 or 7 points. Teasing a line through both of those key numbers, such as +1.5 to +7.5 or -7.5 to -1.5, has historically won
        at a much higher rate than other teasers.
      </P>
      <UL>
        <li>Pushes usually drop the leg, which turns a two-team teaser into a straight bet at reduced odds at many books. Check the house rules.</li>
        <li>Basketball and college football margins are spread out more evenly, so teasers there rarely clear the break-even rate.</li>
      </UL>
    </GuideLayout>
  );
}
