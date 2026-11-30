import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { InfoPage } from "@/components/layout/InfoPage";
import { H2, P } from "@/components/layout/Prose";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Use",
  description: "LineMath's calculators are informational and educational tools. Read the terms for using this site.",
  path: "/terms",
});

const LAST_UPDATED = "November 29, 2026";
const link = "text-accent underline underline-offset-2";

export default function TermsPage() {
  return (
    <InfoPage title="Terms of Use" intro="By using LineMath you agree to these terms. We've written them in plain language.">
      <P>Last updated {LAST_UPDATED}.</P>
      <H2>What LineMath is</H2>
      <P>
        LineMath is a free set of betting calculators, guides and odds comparisons. We are not a sportsbook: we don&apos;t take bets, hold
        money or pay out winnings.
      </P>
      <H2>Informational use only</H2>
      <P>
        All calculators, guides, odds, news, schedules, and player data are provided for information and education. They are not
        financial, legal, or betting advice, and we make no guarantee of profit. Odds change quickly; verify every price and payout with
        your sportsbook before betting.
      </P>
      <H2>Eligibility and responsible play</H2>
      <P>
        You must be 21 or older, and sports betting must be legal where you are, to act on any information here. If gambling stops being
        fun, see our <Link className={link} href="/responsible-gambling">responsible gambling</Link> page or call 1-800-GAMBLER.
      </P>
      <H2>Sportsbook links</H2>
      <P>
        Some links to sportsbooks may be affiliate links that pay us a commission, at no cost to you; see our{" "}
        <Link className={link} href="/advertising-disclosure">advertising disclosure</Link>. We link to sportsbooks and news sources we
        don&apos;t control, and their terms and privacy practices apply once you leave LineMath.
      </P>
      <H2>Pick&apos;em and nicknames</H2>
      <P>
        The pick&apos;em is free to play, with no entry fee, no purchase, and no prizes. One player per person. Nicknames must not be
        offensive, impersonate anyone, or advertise. We may remove any nickname or player, correct or void scores, or reset the
        leaderboard at our discretion.
      </P>
      <H2>Acceptable use</H2>
      <P>
        Don&apos;t try to break, overload or get around limits on the site; don&apos;t create fake or automated pick&apos;em players; and
        don&apos;t scrape the site in a way that slows it down for others. We may block access for anyone who does.
      </P>
      <H2>Our content</H2>
      <P>
        The site&apos;s design, text, guides and code belong to LineMath. You&apos;re welcome to link to any page, quote short passages with
        credit, and use the free <Link className={link} href="/embed">embeddable calculators</Link> as provided. Please don&apos;t copy whole
        pages or present our work as your own.
      </P>
      <H2>No warranty</H2>
      <P>
        We work to keep results exact and tested, but the site is provided &quot;as is&quot; and &quot;as available,&quot; without warranties
        of any kind. Sports data, odds and news may be delayed, incomplete, or wrong, and features may change or go offline.
      </P>
      <H2>Limitation of liability</H2>
      <P>
        To the fullest extent the law allows, LineMath is not liable for any betting losses or for indirect, incidental or consequential
        damages arising from use of the site. Because the site is free, our total liability for any claim is limited to US$100. Some
        places don&apos;t allow these limits, so they may not all apply to you.
      </P>
      <H2>Changes</H2>
      <P>
        We may update the site and these terms at any time. If we do, we&apos;ll change the date at the top, and continuing to use the site
        means you accept the updated terms. If any part of these terms can&apos;t be enforced, the rest still applies.
      </P>
      {CONTACT_EMAIL && (
        <>
          <H2>Contact</H2>
          <P>
            Email <a className={link} href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </P>
        </>
      )}
    </InfoPage>
  );
}
