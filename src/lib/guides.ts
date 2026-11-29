export interface GuideMeta {
  slug: string;
  title: string;
  description: string;
  /** Calculators this guide links into. */
  calculators: string[];
}

export const GUIDES: GuideMeta[] = [
  {
    slug: "how-to-read-american-odds",
    title: "How to Read American Odds",
    description: "What +150 and -110 actually mean, how to convert them to decimal odds and win probability, and the formulas behind it.",
    calculators: ["odds-converter", "betting-odds-calculator"],
  },
  {
    slug: "what-is-vig",
    title: "What Is Vig (Juice) in Sports Betting?",
    description: "How sportsbooks build a margin into every line, how to measure it, and how to strip it out to find fair odds.",
    calculators: ["vig-calculator", "no-vig-calculator"],
  },
  {
    slug: "how-parlays-are-priced",
    title: "How Parlays Are Priced",
    description: "Why parlay odds multiply, what a push does to a parlay, and why the sportsbook's margin compounds on every leg.",
    calculators: ["parlay-calculator", "ev-calculator"],
  },
  {
    slug: "what-is-closing-line-value",
    title: "What Is Closing Line Value (CLV)?",
    description: "Why beating the closing line is the best short-term signal that you are a winning bettor, and how to calculate it.",
    calculators: ["clv-calculator", "bet-tracker"],
  },
  {
    slug: "what-is-expected-value",
    title: "What Is Expected Value (EV) in Sports Betting?",
    description: "How to turn a win probability and odds into the average profit of a bet, and why +EV is the only thing that matters long term.",
    calculators: ["ev-calculator", "no-vig-calculator"],
  },
  {
    slug: "kelly-criterion-explained",
    title: "The Kelly Criterion Explained for Bettors",
    description: "How much of your bankroll to stake on a +EV bet, why most bettors use half or quarter Kelly, and the formula behind it.",
    calculators: ["kelly-calculator", "ev-calculator"],
  },
  {
    slug: "how-to-read-point-spreads",
    title: "How to Read Point Spreads (and Convert Them to Moneylines)",
    description: "What -3.5 and +3.5 mean, how pushes work on whole-number spreads, and how a spread maps to an approximate moneyline.",
    calculators: ["spread-to-moneyline-calculator", "implied-probability-calculator"],
  },
  {
    slug: "what-is-hedging",
    title: "What Is Hedging a Bet? How to Lock In Profit",
    description: "How hedging works on futures, parlays and live bets, how to find the exact hedge stake for an equal profit, and when hedging is worth it.",
    calculators: ["hedge-calculator", "arbitrage-calculator"],
  },
  {
    slug: "how-teasers-work",
    title: "How Teasers Work (and When They Are Worth It)",
    description: "What a teaser is, how moving the line by 6 points changes the odds, the win rate each leg needs to break even, and why key numbers matter.",
    calculators: ["teaser-calculator", "parlay-calculator"],
  },
  {
    slug: "moneyline-vs-spread",
    title: "Moneyline vs Point Spread: Which Bet Should You Make?",
    description: "The difference between a moneyline and a spread bet, how each pays out, how they relate to each other, and when one is the better choice.",
    calculators: ["spread-to-moneyline-calculator", "betting-odds-calculator"],
  },
  {
    slug: "what-is-a-round-robin-bet",
    title: "What Is a Round Robin Bet?",
    description: "How a round robin splits your picks into every possible parlay, what it costs, and how the payout changes when some of your picks lose.",
    calculators: ["round-robin-calculator", "parlay-calculator"],
  },
  {
    slug: "how-to-use-bonus-bets",
    title: "How to Turn Bonus Bets Into Cash",
    description: "Why a sportsbook bonus bet is worth less than cash, how to hedge one to lock in about 60-75% of its value, and which odds to use.",
    calculators: ["bonus-bet-calculator", "hedge-calculator"],
  },
  {
    slug: "what-is-arbitrage-betting",
    title: "What Is Arbitrage Betting?",
    description: "How an arbitrage (arb) works, how to split your stake for an equal payout, how big arbs usually are, and the practical risks that come with them.",
    calculators: ["arbitrage-calculator", "vig-calculator"],
  },
];

export function getGuide(slug: string): GuideMeta | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
