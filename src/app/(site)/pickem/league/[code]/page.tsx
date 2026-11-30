import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLeague, leagueStandings } from "@/lib/pickem/leagues";
import { isPickemConfigured } from "@/lib/pickem/store";
import { weekId, weekLabel } from "@/lib/pickem/rules";
import { PageHead } from "@/components/layout/PageHead";
import { LeagueInvite } from "@/components/pickem/LeagueInvite";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const league = isPickemConfigured() ? await getLeague((await params).code) : null;
  const title = league ? `${league.name}: private pick'em league` : "Pick'em league";
  return {
    title,
    description: "A private LineMath pick'em league. Free: pick a nickname, pick winners, underdogs score more.",
    robots: { index: false, follow: true },
    openGraph: { title, description: "Join my free pick'em league on LineMath.", images: ["/og/pickem"] },
  };
}

export default async function LeaguePage({ params }: { params: Promise<{ code: string }> }) {
  if (!isPickemConfigured()) notFound();
  const league = await getLeague((await params).code);
  if (!league) notFound();
  const week = weekId(new Date());
  const rows = await leagueStandings(league, week);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-14 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40 [&>*]:max-w-[1040px]">
      <PageHead title={league.name} note={<Link href="/pickem" className="hover:text-ink hover:underline">Private pick&apos;em league · code {league.code}</Link>}>
        <p>
          Everyone plays the same free weekly pick&apos;em. This page ranks just this league: by this week&apos;s points, then all-time points.
        </p>
      </PageHead>

      <LeagueInvite code={league.code} name={league.name} />

      <section aria-labelledby="standings" className="flex flex-col gap-4">
        <h2 id="standings" className="font-display text-[clamp(32px,3.6vw,52px)] leading-none font-extrabold tracking-tight uppercase">
          Standings, week of {weekLabel(week)}
        </h2>
        {rows.length === 0 ? (
          <p className="text-[17px]">No members yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg bg-surface">
            <table className="w-full min-w-[420px] text-left text-[16px]">
              <thead>
                <tr className="text-[14px] text-ink-dim">
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">Player</th>
                  <th className="px-4 py-3 text-right font-medium">This week</th>
                  <th className="px-4 py-3 text-right font-medium">All-time</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.nickname} className="even:bg-ground">
                    <td className="px-4 py-2.5 tabular-nums">{r.rank}</td>
                    <td className="px-4 py-2.5 font-semibold">
                      {r.nickname}
                      {r.isOwner && <span className="ml-2 text-[14px] font-normal text-ink-dim">commissioner</span>}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{r.week.toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{r.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-[15px] text-ink-dim">Points: what a $10 bet would have won at the price when you picked. All-time counts from when leagues launched.</p>
      </section>

      <Link href="/pickem" className="font-display text-[32px] font-bold tracking-tight uppercase underline-offset-8 hover:text-accent hover:underline">
        Make this week&apos;s picks →
      </Link>
    </div>
  );
}
