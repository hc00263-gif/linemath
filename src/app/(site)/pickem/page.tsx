import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { isPickemConfigured, leaderboard, slate } from "@/lib/pickem/store";
import { weekId, weekLabel } from "@/lib/pickem/rules";
import { PickemClient } from "@/components/pickem/PickemClient";
import { PageHead } from "@/components/layout/PageHead";
import { LeaguesPanel } from "@/components/pickem/LeaguesPanel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Free Pick'em Contest — Pick Winners, Beat the Odds",
  description:
    "A free weekly pick'em: pick NFL, NBA, NHL, college football and UFC winners with just a nickname. Underdogs score more, exactly like the real line. No money, no signup.",
  path: "/pickem",
});

export default async function PickemPage() {
  const now = new Date();
  const week = weekId(now);
  const configured = isPickemConfigured();
  const [games, board] = configured ? await Promise.all([slate(now), leaderboard(week)]) : [[], []];

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-14 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <PageHead title="Pick winners. Beat the line." note={<>Free weekly pick&apos;em, week of {weekLabel(week)}</>}>
        <p>
          Pick the winner of any game this week. A correct pick scores what a $10 bet would have won at the best price when you picked it,
          so a +200 underdog is worth 20 points and a -200 favorite 5. Picks lock at kickoff. Free, no money, no prizes.
        </p>
      </PageHead>

      {configured ? <PickemClient games={games} /> : <p className="text-sm text-ink-dim">The pick&apos;em isn&apos;t available right now.</p>}

      <section aria-labelledby="leagues-heading" className="flex flex-col gap-5">
        <h2 id="leagues-heading" className="font-display text-[clamp(32px,3.6vw,52px)] leading-none font-extrabold tracking-tight uppercase">
          Private leagues
        </h2>
        {configured ? <LeaguesPanel /> : <p className="text-[17px]">Leagues aren&apos;t available right now.</p>}
      </section>

      <section aria-labelledby="leaderboard" className="flex flex-col gap-3">
        <h2 id="leaderboard" className="font-display text-[clamp(32px,3.6vw,52px)] leading-none font-extrabold tracking-tight uppercase">
          This week&apos;s leaderboard
        </h2>
        {board.length === 0 ? (
          <p className="text-[17px]">No graded picks yet this week. Points appear once games are final.</p>
        ) : (
          <div className="max-w-3xl overflow-x-auto rounded-lg bg-surface">
            <table className="w-full text-sm">
              <thead className="bg-fill text-left text-[13px] text-ink-dim uppercase">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Player</th>
                  <th className="px-3 py-2 text-right">W–L</th>
                  <th className="px-3 py-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="[&>*:nth-child(even)]:bg-ground">
                {board.map((row) => (
                  <tr key={`${row.rank}-${row.nickname}`}>
                    <td className="px-3 py-2 tabular-nums">{row.rank}</td>
                    <td className="px-3 py-2">{row.nickname}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {row.wins}–{row.losses}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-semibold text-accent">{row.points.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-[13px] leading-relaxed text-ink-dim">
        For fun and learning only: no entry fee, no prizes, nothing to win. Prices are snapshots from public odds feeds. 21+. Gambling problem?
        Call 1-800-GAMBLER or see{" "}
        <Link href="/responsible-gambling" className="underline underline-offset-2">
          responsible gambling
        </Link>
        .
      </p>
    </div>
  );
}
