import { CALCULATORS } from "@/lib/calculators";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/seo";
import { FUTURES_MARKETS } from "@/lib/futures/espn";
import { HUB_LEAGUES } from "@/lib/hub/leagues";

export const dynamic = "force-static";

/** Plain-text site summary for AI assistants and crawlers (llms.txt convention). */
export function GET() {
  const lines = [
    "# LineMath",
    "",
    "> Free, exact sports betting calculators for US bettors. American-odds native, no signup, all math runs in the browser.",
    "",
    "## Calculators",
    ...CALCULATORS.map((c) => `- [${c.shortTitle}](${SITE_URL}/${c.slug}): ${c.description}`),
    "",
    "## Guides",
    ...GUIDES.map((g) => `- [${g.title}](${SITE_URL}/guides/${g.slug}): ${g.description}`),
    "",
    "## Odds data",
    `- [Player prop checker](${SITE_URL}/prop-checker): NBA, NHL and NFL hit rates against any line, with the break-even rate for the price`,
    `- Daily prop hit-rate sheets: [NBA](${SITE_URL}/props/nba), [NHL](${SITE_URL}/props/nhl), [NFL](${SITE_URL}/props/nfl); [graded daily test](${SITE_URL}/props/record); [NFL defense vs position](${SITE_URL}/props/nfl-defense-vs-position)`,
    `- [Best odds](${SITE_URL}/best-odds): best price on every side of every game across US sportsbooks, refreshed several times a day`,
    ...HUB_LEAGUES.map((l) => `- [${l.label} odds](${SITE_URL}/best-odds/${l.slug}): every ${l.label} game, with per-game pages and team pages`),
    `- [Arbitrage finder](${SITE_URL}/best-odds/arbs) and [outlier lines](${SITE_URL}/best-odds/outliers)`,
    "- Every game page charts line movement: the fair win chance and the best moneyline, spread and total since we first saw the game",
    `- [Championship odds](${SITE_URL}/futures): futures for ${FUTURES_MARKETS.map((m) => m.label).join(", ")}, with fair chances and weekly movement`,
    "",
    "## Games",
    `- [The Daily Line](${SITE_URL}/daily): five betting-math questions a day, the same for everyone, with streaks`,
    `- [Pick'em](${SITE_URL}/pickem): a free weekly contest with private leagues for friends`,
    `- [Odds IQ quiz](${SITE_URL}/quiz): ten questions on odds math`,
    "",
    "## Reference",
    `- [Odds explained](${SITE_URL}/odds): what any American price means — payout, decimal, win probability`,
    `- [Embed a calculator](${SITE_URL}/embed): free embeddable calculators`,
    "",
    "## About",
    `- [About & methodology](${SITE_URL}/about): how the math is computed and tested`,
    `- [Responsible gambling](${SITE_URL}/responsible-gambling): 21+, 1-800-GAMBLER`,
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
