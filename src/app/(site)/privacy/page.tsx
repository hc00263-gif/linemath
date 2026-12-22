import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { InfoPage } from "@/components/layout/InfoPage";
import { H2, P, UL } from "@/components/layout/Prose";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description: "LineMath has no accounts and runs calculators in your browser. See exactly what limited data the site collects.",
  path: "/privacy",
});

const LAST_UPDATED = "December 22, 2026";
const link = "text-accent underline underline-offset-2";

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy Policy" intro="LineMath has no accounts and never asks for your name, email or payment details.">
      <P>Last updated {LAST_UPDATED}. This policy covers linemath.com, run by LineMath (&quot;we&quot;).</P>
      <H2>Calculators</H2>
      <P>Calculator stakes, odds, and results are computed in your browser and are never transmitted to or stored on our servers.</P>
      <H2>What we do collect</H2>
      <UL>
        <li>
          <strong className="text-ink">Aggregate analytics:</strong> we use Vercel Analytics to count page views and referrers. It is cookie-free and does not build personal profiles.
        </li>
        <li>
          <strong className="text-ink">Tool counts:</strong> we keep a daily tally of how many visits used each tool and how many came back. It holds totals only: no ID, and nothing you typed. To tell a return visit from a first one, your browser stores the date of your first visit; that date is never sent to us.
        </li>
        <li>
          <strong className="text-ink">Prop checker:</strong> the league and player you look up are sent to our server so it can fetch their public game log from ESPN. We don&apos;t save your lookups, and your line and price stay in your browser.
        </li>
        <li>
          <strong className="text-ink">Breaking-news alerts (optional):</strong> if you turn them on, your browser&apos;s push subscription (an anonymous endpoint and keys supplied by your browser) is stored so we can send alerts. Turn alerts off on the News page to delete it; we also delete it automatically once your browser reports it is no longer valid.
        </li>
        <li>
          <strong className="text-ink">Price alerts (optional):</strong> if you set one, we store your browser&apos;s push subscription with the game, side and target price, so we can notify you. Each alert is deleted when it fires, when the game starts, or when you remove it.
        </li>
        <li>
          <strong className="text-ink">Pick&apos;em (optional):</strong> if you join, we store the nickname you choose (shown publicly on the leaderboard), your picks and points, and a scrambled copy of a random code saved in your browser that identifies you. There is no email or password. We keep this so past leaderboards stay accurate; ask us to remove your nickname and picks at any time.
        </li>
        <li>
          <strong className="text-ink">Abuse protection:</strong> to stop spam, we count requests to alerts, news alerts, the pick&apos;em, the prop checker and tool counts per IP address. Those counters expire within an hour.
        </li>
        <li>
          <strong className="text-ink">Email you send us:</strong> if you write to us, we keep your message and email address so we can reply. We don&apos;t add you to any mailing list.
        </li>
        <li>
          <strong className="text-ink">Shared links:</strong> the “Share this result” button puts your calculator inputs in the web address so you can share them. Anyone with the link can see those numbers, so don&apos;t share a link you wouldn&apos;t want others to read.
        </li>
        <li>
          <strong className="text-ink">Server logs:</strong> our host may keep standard request logs (such as IP address) for security and operations.
        </li>
      </UL>
      <H2>Cookies and storage on your device</H2>
      <P>
        LineMath sets no cookies and uses no advertising or cross-site trackers. A few features save data in your browser&apos;s local
        storage so they work without an account (and a first-visit date, described above): your parlay slip, bet tracker, the list of price alerts you set, and your pick&apos;em
        code. Quiz answers are never sent anywhere. That data never leaves your device unless a feature above says so, and clearing your
        browser data deletes it.
      </P>
      <H2>Who processes data for us</H2>
      <P>We use a small number of service providers, only to run the site:</P>
      <UL>
        <li><strong className="text-ink">Vercel</strong> hosts the site, keeps request logs and provides the cookie-free analytics.</li>
        <li><strong className="text-ink">Upstash</strong> stores alert subscriptions and pick&apos;em data in its database.</li>
        <li><strong className="text-ink">Your browser&apos;s push service</strong> (Google, Mozilla, Apple or Microsoft, depending on your browser) delivers notifications you opted into.</li>
        <li><strong className="text-ink">Cloudflare</strong> runs our domain&apos;s DNS and forwards email sent to our contact address.</li>
      </UL>
      <P>These providers may process data in the United States and other countries. We don&apos;t sell or rent personal information, and we don&apos;t share it for advertising.</P>
      <H2>Third parties</H2>
      <P>
        If you click a sportsbook link, that company may set its own cookies and track the referral (see our{" "}
        <Link className={link} href="/advertising-disclosure">advertising disclosure</Link>). Their privacy policy governs that data.
      </P>
      <P>
        Final scores for the pick&apos;em come from public scoreboards (ESPN and TheSportsDB). We only fetch scores from them; no information
        about you is sent.
      </P>
      <H2>Your choices and rights</H2>
      <P>
        You can turn off alerts in your browser or on the site at any time. Because we don&apos;t have accounts, the only data we can link to
        you is a pick&apos;em nickname or an email you sent us. You can ask us to access, correct or delete it, and we&apos;ll reply within 30
        days. Depending on where you live, you may also have the right to complain to your local data-protection authority.
      </P>
      <H2>Age</H2>
      <P>
        LineMath is meant for adults 21 and over. We don&apos;t knowingly collect information from anyone younger; if you believe a minor has
        joined the pick&apos;em, tell us and we&apos;ll remove it.
      </P>
      <H2>Changes</H2>
      <P>If we change what we collect, we&apos;ll update this page and the date at the top.</P>
      {CONTACT_EMAIL && (
        <>
          <H2>Contact</H2>
          <P>
            Questions, or want your pick&apos;em nickname removed? Email <a className={link} href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </P>
        </>
      )}
    </InfoPage>
  );
}
