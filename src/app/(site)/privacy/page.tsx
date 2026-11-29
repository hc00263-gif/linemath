import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { InfoPage } from "@/components/layout/InfoPage";
import { H2, P, UL } from "@/components/layout/Prose";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description: "LineMath has no accounts and runs calculators in your browser. See exactly what limited data the site collects.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy Policy" intro="LineMath has no accounts and never asks for your name, email or payment details.">
      <H2>Calculators</H2>
      <P>Stakes, odds, and results are computed in your browser and are never transmitted to or stored on our servers.</P>
      <H2>What we do collect</H2>
      <UL>
        <li>
          <strong className="text-ink">Aggregate analytics:</strong> we use Vercel Analytics to count page views and referrers. It is cookie-free and does not build personal profiles.
        </li>
        <li>
          <strong className="text-ink">Breaking-news alerts (optional):</strong> if you turn them on, your browser&apos;s push subscription (an anonymous endpoint and keys supplied by your browser) is stored so we can send alerts. Turn alerts off on the News page to delete it.
        </li>
        <li>
          <strong className="text-ink">Price alerts (optional):</strong> if you set one, we store your browser&apos;s push subscription with the game, side and target price, so we can notify you. Each alert is deleted when it fires, when the game starts, or when you remove it.
        </li>
        <li>
          <strong className="text-ink">Pick&apos;em (optional):</strong> if you join, we store the nickname you choose (shown publicly on the leaderboard), your picks and points, and a scrambled copy of a random code saved in your browser that identifies you. There is no email or password. Ask us to remove your nickname at any time.
        </li>
        <li>
          <strong className="text-ink">Parlay slip and quiz:</strong> picks you add to the slip stay in your browser&apos;s local storage. Quiz answers are never sent anywhere.
        </li>
        <li>
          <strong className="text-ink">Abuse protection:</strong> to stop spam, we count requests to alerts, news alerts and the pick&apos;em per IP address. Those counters expire within an hour.
        </li>
        <li>
          <strong className="text-ink">Bet tracker (optional):</strong> bets you log are saved only in your browser&apos;s local storage on your device. They are never sent to LineMath, and clearing your browser data deletes them.
        </li>
        <li>
          <strong className="text-ink">Shared links:</strong> the “Share this result” button puts your calculator inputs in the web address so you can share them. Anyone with the link can see those numbers, so don&apos;t share a link you wouldn&apos;t want others to read.
        </li>
        <li>
          <strong className="text-ink">Server logs:</strong> our host may keep standard request logs (such as IP address) for security and operations.
        </li>
      </UL>
      <H2>Third parties</H2>
      <P>If you click a sportsbook link, that company may set its own cookies and track the referral. Their privacy policy governs that data.</P>
      <P>
        Final scores for the pick&apos;em come from public scoreboards (ESPN and TheSportsDB). We only fetch scores from them; no information
        about you is sent.
      </P>
      {CONTACT_EMAIL && (
        <>
        <H2>Contact</H2>
        <P>
          Questions, or want your pick&apos;em nickname removed? Email <a className="text-accent underline underline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </P>
        </>
      )}
    </InfoPage>
  );
}
