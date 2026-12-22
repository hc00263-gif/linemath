import type { Metadata } from "next";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { PageHead } from "@/components/layout/PageHead";
import { BreadcrumbSchema } from "@/components/layout/Schema";
import { PropsNav } from "@/components/props/PropsNav";
import { getDefense } from "@/lib/props/build";
import { DEFENSE_COLUMNS, POSITIONS } from "@/lib/props/defense";

export const revalidate = 3600;

export const metadata: Metadata = pageMetadata({
  title: "NFL Defense vs Position: Yards Allowed to QB, RB, WR & TE",
  description: "What every NFL defense allows per game to quarterbacks, running backs, receivers and tight ends this season, softest first. Free, updated weekly.",
  path: "/props/nfl-defense-vs-position",
});

const NAMES = { QB: "Quarterbacks", RB: "Running backs", WR: "Wide receivers", TE: "Tight ends" };

export default async function DefensePage() {
  const table = await getDefense();
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <BreadcrumbSchema items={[{ name: "Home", url: SITE_URL }, { name: "NFL defense vs position", url: `${SITE_URL}/props/nfl-defense-vs-position` }]} />
      <PageHead title="NFL defense vs position">
        <p>What each defense gives up per game to every position, softest first.{table ? ` ${table.season} regular season through week ${table.week}.` : ""}</p>
      </PageHead>
      <PropsNav current="/props/nfl-defense-vs-position" />
      {table ? (
        <div className="grid grid-cols-1 gap-x-8 gap-y-14 xl:grid-cols-2">
          {POSITIONS.map((p) => (
            <section key={p} aria-labelledby={`pos-${p}`} className="flex flex-col gap-4">
              <h2 id={`pos-${p}`} className="font-display text-[clamp(28px,3vw,44px)] leading-none font-extrabold tracking-tight uppercase">
                {NAMES[p]}
              </h2>
              <div className="overflow-x-auto bg-surface">
                <table className="w-full min-w-[420px] text-left text-[15px] tabular-nums">
                  <thead className="text-[14px] text-ink-dim">
                    <tr>
                      <th className="px-4 py-3 font-medium">Defense</th>
                      {DEFENSE_COLUMNS[p].map((c) => (
                        <th key={c.key} className="px-4 py-3 text-right font-medium">
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {table.positions[p].map((r, i) => (
                      <tr key={r.team} className="even:bg-ground">
                        <td className="px-4 py-2">
                          <span className="mr-3 inline-block w-6 text-right text-ink-dim">{i + 1}</span>
                          <span className="font-semibold">{r.team}</span>
                        </td>
                        {DEFENSE_COLUMNS[p].map((c) => (
                          <td key={c.key} className="px-4 py-2 text-right">
                            {r.values[c.key].toFixed(1)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <p className="text-[19px]">The table is being rebuilt. Check back shortly.</p>
      )}
      <p className="max-w-[68ch] text-[15px] text-ink-dim">
        Totals for everyone at the position, divided by games played. A soft defense also reflects the opponents it has faced. Data:{" "}
        <a href="https://github.com/nflverse/nflverse-data" className="underline underline-offset-2" rel="noopener noreferrer" target="_blank">
          nflverse
        </a>
        ,{" "}
        <a href="https://creativecommons.org/licenses/by/4.0/" className="underline underline-offset-2" rel="noopener noreferrer" target="_blank">
          CC BY 4.0
        </a>
        , averaged by LineMath. 21+. Gambling problem? Call 1-800-GAMBLER.
      </p>
    </div>
  );
}
