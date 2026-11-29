import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getGuide } from "@/lib/guides";
import { GuideLayout } from "@/components/layout/GuideLayout";
import { H2, P, UL } from "@/components/layout/Prose";

const guide = getGuide("moneyline-vs-spread")!;
export const metadata: Metadata = pageMetadata({ title: guide.title, description: guide.description, path: `/guides/${guide.slug}` });

export default function Page() {
  return (
    <GuideLayout guide={guide}>
      <P>
        A moneyline bet is on who wins the game. A spread bet is on the margin: the favorite has to win by more than the spread, and the
        underdog covers by losing by less than it or winning outright.
      </P>
      <H2>How they pay</H2>
      <UL>
        <li><strong>Moneyline:</strong> the price does the work. A heavy favorite might be -250 (risk $250 to win $100) and the underdog +210.</li>
        <li><strong>Spread:</strong> the points do the work, so both sides are usually priced close to -110.</li>
      </UL>
      <H2>Two views of the same game</H2>
      <P>
        A 3-point NFL favorite and a moneyline around -150 describe roughly the same expectation. Because the two markets are linked, comparing
        them is a quick way to spot a price that looks out of line. The spread-to-moneyline calculator estimates one from the other.
      </P>
      <H2>Which is better?</H2>
      <UL>
        <li>Underdogs you expect to win outright usually pay more on the moneyline.</li>
        <li>Big favorites are expensive on the moneyline, so the spread gives a bigger payout if you expect a comfortable win.</li>
        <li>Close games are where the two differ most. Price both, convert them to win probabilities, and take the one that pays more for the same view.</li>
      </UL>
    </GuideLayout>
  );
}
