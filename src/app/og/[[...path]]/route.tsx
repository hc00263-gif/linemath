import { CALCULATORS } from "@/lib/calculators";
import { GUIDES } from "@/lib/guides";
import { SPORTS_TOOLS } from "@/lib/sportsTools";
import { oddsFacts, slugToOdds } from "@/lib/oddsPages";
import { getHubLeague } from "@/lib/hub/leagues";
import { getHubBoard } from "@/lib/hub/store";
import { findGame, findTeam, mainLine, upcomingGames } from "@/lib/hub/games";
import { formatEt, formatPrice } from "@/lib/hub/format";
import { renderOgCard, type OgCard } from "@/lib/og";
import { isResultCardTool, resultCard } from "@/lib/shareCards";
import { dailyRating, parseShareCode, DAILY_LENGTH } from "@/lib/daily";
import { FUTURES_MARKETS, getFuturesMarket, loadFuturesBoard } from "@/lib/futures/espn";

const HOME: OgCard = {
  kicker: "Free betting tools",
  title: "Sports betting calculators",
  subtitle: "Odds converter, parlay, hedge, no-vig, EV, Kelly and more. Plus the best price on every game.",
};

const DAY = 86_400;

/**
 * Share card for a page, looked up from the site's own registries and odds data. The text never comes
 * from the request, so nobody can mint LineMath-branded images that say something we didn't publish.
 */
async function cardFor(path: string[]): Promise<{ card: OgCard; maxAge: number }> {
  const [first, second, third] = path;
  if (!first || first === "home") return { card: HOME, maxAge: DAY };

  if (first === "quiz") {
    return { card: { kicker: "Odds IQ quiz", title: "How sharp is your betting math?", subtitle: "Ten quick questions on odds, parlays, vig and break-even rates." }, maxAge: DAY };
  }

  if (first === "daily") {
    const shared = second ? parseShareCode(second) : null;
    if (shared) {
      const score = shared.marks.filter(Boolean).length;
      return {
        card: {
          kicker: `The Daily Line #${shared.n}`,
          title: dailyRating(score),
          stat: `${score}/${DAILY_LENGTH}`,
          statLabel: "odds questions right",
          subtitle: "Five new betting-math questions every day. Can you beat it?",
        },
        maxAge: DAY * 30,
      };
    }
    return { card: { kicker: "The Daily Line", title: "Five odds questions a day", subtitle: "Same puzzle for everyone. Keep your streak alive." }, maxAge: DAY };
  }

  if (first === "futures") {
    const market = second ? getFuturesMarket(second) : undefined;
    if (!market) {
      return { card: { kicker: "Championship odds", title: "Who wins it all?", subtitle: FUTURES_MARKETS.map((m) => m.label).join(", ") }, maxAge: DAY };
    }
    const board = await loadFuturesBoard(market);
    const fav = board?.rows[0];
    return {
      card: fav
        ? {
            kicker: `${market.label} odds`,
            title: `${fav.team} lead the field`,
            stat: `${(fav.fair * 100).toFixed(1)}%`,
            statLabel: "fair chance to win",
            subtitle: `${fav.american > 0 ? "+" : ""}${fav.american} at ${board!.book}. Every team's price and fair chance on LineMath.`,
          }
        : { kicker: `${market.label} odds`, title: `${market.label} odds`, subtitle: "Every team's price and fair chance to win." },
      maxAge: 3600,
    };
  }

  const calc = CALCULATORS.find((c) => c.slug === first);
  if (calc && !second) return { card: { kicker: "Free calculator", title: calc.shortTitle, subtitle: calc.description }, maxAge: DAY };

  if (first === "guides") {
    const guide = second ? GUIDES.find((g) => g.slug === second) : undefined;
    return guide
      ? { card: { kicker: "Guide", title: guide.title, subtitle: guide.description }, maxAge: DAY }
      : { card: { kicker: "Guides", title: "Sports betting math, explained", subtitle: "Odds, vig, parlays, EV, Kelly and CLV in plain English." }, maxAge: DAY };
  }

  if (first === "odds" && second) {
    const american = slugToOdds(second);
    if (american != null) {
      const f = oddsFacts(american);
      return {
        card: {
          kicker: "Odds explained",
          title: `What ${f.label} odds mean`,
          stat: `${f.odds.implied.toFixed(1)}%`,
          statLabel: "implied win probability",
          subtitle: `$100 at ${f.label} returns $${(100 * f.odds.decimal).toFixed(2)}.`,
        },
        maxAge: DAY,
      };
    }
  }

  if ((first === "best-odds" || first === "teams") && second) {
    const league = getHubLeague(second);
    if (league) {
      const board = await getHubBoard(league.slug);
      if (first === "best-odds" && third && board) {
        const game = findGame(board, third);
        if (game) {
          const ml = mainLine(game, "h2h").filter((s) => s.selection !== "Draw");
          return {
            card: {
              kicker: `${league.label} odds`,
              title: `${game.away} vs ${game.home}`,
              subtitle: `${formatEt(game.start)} · best moneyline ${ml.map((s) => `${s.selection} ${formatPrice(s.best.decimal, "american")}`).join(", ")}`,
            },
            maxAge: 3600,
          };
        }
      }
      if (first === "teams" && third && board) {
        const team = findTeam({ ...board, games: upcomingGames(board) }, third);
        if (team) {
          return { card: { kicker: `${league.label} odds`, title: `${team.name} odds`, subtitle: "Best moneyline, spread and total across sportsbooks." }, maxAge: 3600 };
        }
      }
      if (first === "best-odds" && !third) {
        return { card: { kicker: "Best odds", title: `${league.label} odds`, subtitle: "The best price on every side, compared across sportsbooks." }, maxAge: 3600 };
      }
    }
  }

  const tool = SPORTS_TOOLS.find((t) => t.slug === first);
  if (tool) return { card: { kicker: "LineMath", title: tool.shortTitle, subtitle: tool.description }, maxAge: DAY };

  return { card: HOME, maxAge: DAY };
}

export async function GET(request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  // /og/result/<tool>?<inputs>: a shared calculator result, recomputed from the numbers in the link.
  if (path[0] === "result" && path[1] && isResultCardTool(path[1])) {
    const card = resultCard(path[1], new URL(request.url).searchParams);
    if (card) return renderOgCard(card, { headers: { "Cache-Control": "public, max-age=31536000, immutable" } });
  }
  const { card, maxAge } = await cardFor(path.slice(0, 3));
  return renderOgCard(card, { headers: { "Cache-Control": `public, max-age=${maxAge}, s-maxage=${maxAge}` } });
}
