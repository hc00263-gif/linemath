import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { PageHead } from "@/components/layout/PageHead";
import { H2, P } from "@/components/layout/Prose";
import { PropsNav } from "@/components/props/PropsNav";
import { getTests } from "@/lib/props/build";
import { TEST_SIZE, totals } from "@/lib/props/sheet";
import { STATS, type PropLeague } from "@/lib/props/stats";
import { formatAmerican } from "@/lib/odds/format";

export const revalidate = 600;

export const metadata: Metadata = pageMetadata({
  title: "Do Prop Hit Rates Win? Our Daily Test, Graded",
  description: "Every day we take the ten biggest hit-rate gaps on our NBA and NHL prop sheets and grade them the next day. Every win, loss and push, at the real price.",
  path: "/props/record",
});

const TESTED: { slug: PropLeague; label: string }[] = [
  { slug: "nba", label: "NBA" },
  { slug: "nhl", label: "NHL" },
];
const RESULT = { win: "Won", loss: "Lost", push: "Push", void: "Didn't play" };
const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export default async function RecordPage() {
  const leagues = await Promise.all(TESTED.map(async (l) => ({ ...l, days: await getTests(l.slug) })));
  const summary = leagues.map((l) => ({ ...l, t: totals(l.days.flatMap((d) => d.picks)) }));
  const all = totals(leagues.flatMap((l) => l.days.flatMap((d) => d.picks)));
  const decided = all.wins + all.losses;
  const rows = leagues
    .flatMap((l) => l.days.flatMap((d) => d.picks.map((p) => ({ ...p, league: l, day: d.day }))))
    .sort((a, b) => b.day.localeCompare(a.day))
    .slice(0, 200);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <PageHead title="Do hit rates win?">
        <p>
          We test it. Each afternoon we lock the {TEST_SIZE} biggest gaps on the NBA and NHL sheets, then grade them after the games. Nothing is removed.
        </p>
      </PageHead>
      <PropsNav current="/props/record" />

      {decided > 0 ? (
        <section aria-labelledby="totals" className="flex flex-col gap-4">
          <h2 id="totals" className="font-display text-[clamp(32px,3.6vw,52px)] leading-none font-extrabold tracking-tight uppercase">
            {all.wins}–{all.losses}, {all.units >= 0 ? "+" : "−"}
            {Math.abs(all.units).toFixed(1)} units
          </h2>
          <p className="max-w-[62ch] text-[17px] leading-relaxed">
            That&apos;s {((all.wins / decided) * 100).toFixed(1)}% won, against the {((all.need ?? 0) * 100).toFixed(1)}% these prices needed, betting one unit on each.
            {decided < 300 && ` ${decided} graded bets is still too few to tell skill from luck.`}
          </p>
          <ul className="flex flex-wrap gap-x-8 gap-y-1 text-[16px] tabular-nums">
            {summary.map((s) => (
              <li key={s.slug}>
                {s.label}: {s.t.wins}–{s.t.losses}
                {s.t.pushes > 0 ? `, ${s.t.pushes} pushed` : ""}, {s.t.units >= 0 ? "+" : "−"}
                {Math.abs(s.t.units).toFixed(1)} units
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="max-w-[60ch] text-[19px] leading-snug">Nothing graded yet. The first results appear the morning after the first test.</p>
      )}

      {rows.length > 0 && (
        <div className="max-w-[1040px] overflow-x-auto bg-surface">
          <table className="w-full min-w-[620px] text-left text-[15px] tabular-nums">
            <thead className="text-[14px] text-ink-dim">
              <tr>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Player</th>
                <th className="px-4 py-3 font-medium">Bet</th>
                <th className="px-4 py-3 text-right font-medium">Price</th>
                <th className="px-4 py-3 text-right font-medium">Actual</th>
                <th className="px-4 py-3 text-right font-medium">Result</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={`${p.league.slug}:${p.day}:${p.id}`} className="even:bg-ground">
                  <td className="px-4 py-2.5">{day(p.day)}</td>
                  <td className="px-4 py-2.5 font-semibold">{p.name}</td>
                  <td className="px-4 py-2.5">
                    {p.side === "over" ? "Over" : "Under"} {p.line} {STATS[p.league.slug].find((s) => s.key === p.stat)?.label.toLowerCase()}
                  </td>
                  <td className="px-4 py-2.5 text-right">{formatAmerican(p.price)}</td>
                  <td className="px-4 py-2.5 text-right">{p.actual ?? ""}</td>
                  <td className={`px-4 py-2.5 text-right font-semibold ${p.result === "win" ? "text-positive" : p.result === "loss" ? "text-negative" : ""}`}>{p.result ? RESULT[p.result] : "Pending"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex max-w-[68ch] flex-col gap-4 text-[17px] leading-relaxed">
        <H2>The rules</H2>
        <P>
          One line per player, priced between -200 and +200, for games that haven&apos;t started. The list is set once a day after noon Eastern and never
          changed. Results come from the player&apos;s official game log. If a player doesn&apos;t play, the bet is void and doesn&apos;t count.
        </P>
        <P>
          These aren&apos;t picks, and we don&apos;t expect them to beat the sportsbook. The point is to find out in public. NFL lines aren&apos;t tested because
          the feed doesn&apos;t publish their prices. 21+. Gambling problem? Call 1-800-GAMBLER.
        </P>
      </div>
    </div>
  );
}
