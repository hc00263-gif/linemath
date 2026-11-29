import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { isPickemConfigured, leaderboard, slate } from "@/lib/pickem/store";
import { weekId, weekLabel } from "@/lib/pickem/rules";
import { PickemClient } from "@/components/pickem/PickemClient";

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
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-8">
      <div className="flex max-w-[65ch] flex-col gap-2">
        <p className="font-mono text-xs tracking-wide text-ink-dim uppercase">Pick&apos;em · week of {weekLabel(week)}</p>
        <h1 className="font-display text-4xl leading-none font-bold tracking-tight uppercase">Pick winners. Beat the line.</h1>
        <p className="text-ink-dim">
          Pick the winner of any game this week. A correct pick scores what a $10 bet would have won at the best price when you picked it,
          so a +200 underdog is worth 20 points and a -200 favorite 5. Picks lock at kickoff. Free, no money, no prizes.
        </p>
      </div>

      {configured ? <PickemClient games={games} /> : <p className="text-sm text-ink-dim">The pick&apos;em isn&apos;t available right now.</p>}

      <section aria-labelledby="leaderboard" className="flex flex-col gap-3">
        <h2 id="leaderboard" className="font-display text-2xl font-bold uppercase">
          This week&apos;s leaderboard
        </h2>
        {board.length === 0 ? (
          <p className="text-sm text-ink-dim">No graded picks yet this week. Points appear once games are final.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-fill text-left text-xs text-ink-dim uppercase">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Player</th>
                  <th className="px-3 py-2 text-right">W–L</th>
                  <th className="px-3 py-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {board.map((row) => (
                  <tr key={`${row.rank}-${row.nickname}`}>
                    <td className="px-3 py-2 font-mono">{row.rank}</td>
                    <td className="px-3 py-2">{row.nickname}</td>
                    <td className="px-3 py-2 text-right font-mono">
                      {row.wins}–{row.losses}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-accent">{row.points.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs leading-relaxed text-ink-dim">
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
