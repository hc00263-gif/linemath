import { CALCULATORS } from "@/lib/calculators";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/seo";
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
    `- [Best odds](${SITE_URL}/best-odds): best price on every side of every game across US sportsbooks, refreshed several times a day`,
    ...HUB_LEAGUES.map((l) => `- [${l.label} odds](${SITE_URL}/best-odds/${l.slug}): every ${l.label} game, with per-game pages and team pages`),
    `- [Arbitrage finder](${SITE_URL}/best-odds/arbs) and [outlier lines](${SITE_URL}/best-odds/outliers)`,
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
