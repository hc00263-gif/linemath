export interface CalculatorMeta {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  /** Longer search-result description (about 140-160 characters); falls back to `description`. */
  metaDescription?: string;
  /** Slugs of the calculators most relevant to this one, for internal linking. */
  related?: string[];
}

/** Single source of truth for every calculator's route, nav label, and card copy. */
export const CALCULATORS: CalculatorMeta[] = [
  {
    slug: "odds-converter",
    title: "Odds Converter — American, Decimal & Fractional",
    shortTitle: "Odds Converter",
    description: "Convert American, decimal, fractional, and implied probability instantly.",
    metaDescription: "Free odds converter: switch between American, decimal and fractional odds and implied probability instantly. Works on any device, no signup needed.",
  },
  {
    slug: "betting-odds-calculator",
    title: "Betting Odds Calculator — Bet Payout & Profit",
    shortTitle: "Betting Odds Calculator",
    description: "Enter a stake and odds to see payout, profit, and implied win probability.",
    metaDescription: "Free betting odds calculator: enter your stake and American, decimal or fractional odds to see your payout, profit and implied win probability.",
  },
  {
    slug: "parlay-calculator",
    title: "Parlay Calculator — Free Parlay Odds & Payout",
    shortTitle: "Parlay Calculator",
    description: "Combine up to 12 legs and see true parlay odds and payout, pushes included.",
    metaDescription: "Free parlay calculator: combine up to 12 legs in American or decimal odds to see true parlay odds and payout, with pushes and ties handled correctly.",
    related: ["round-robin-calculator", "teaser-calculator", "ev-calculator", "betting-odds-calculator"],
  },
  {
    slug: "hedge-calculator",
    title: "Hedge Calculator — Lock In Guaranteed Profit",
    shortTitle: "Hedge Calculator",
    description: "Find the exact hedge stake for an equal guaranteed profit on both outcomes.",
    metaDescription: "Free hedge calculator: find the exact hedge bet to lock in a guaranteed profit or cut your losses on a futures, parlay or live bet. No signup.",
  },
  {
    slug: "bonus-bet-calculator",
    title: "Bonus Bet Calculator — Free Bet Conversion Calculator",
    shortTitle: "Bonus Bet Calculator",
    description: "Convert a bonus or free bet into guaranteed cash — stake isn't returned.",
    metaDescription: "Free bonus bet calculator: turn a sportsbook free bet into guaranteed cash. See the best hedge stake, the locked-in profit and your conversion rate.",
  },
  {
    slug: "fantasy-points-calculator",
    title: "Fantasy Points Calculator — Standard, Half-PPR & PPR",
    shortTitle: "Fantasy Points Calculator",
    description: "Enter a stat line and see fantasy points across Standard, Half-PPR, and PPR scoring.",
    metaDescription: "Fantasy football points calculator: enter any stat line to see points under Standard, Half-PPR and full PPR scoring, side by side, for free.",
  },
  {
    slug: "draft-pick-calculator",
    title: "Fantasy Draft Pick Calculator — Snake Draft Order",
    shortTitle: "Draft Pick Calculator",
    description: "See exactly which overall picks you get in a snake draft, with optional 3RR.",
    metaDescription: "Fantasy draft pick calculator: see exactly which overall picks you get in every round of a snake draft, including third-round reversal leagues.",
  },
  {
    slug: "no-vig-calculator",
    title: "No-Vig Calculator — Fair Odds & Devig Calculator",
    shortTitle: "No-Vig Calculator",
    description: "Strip the sportsbook's margin out of any line to see true fair odds and win probabilities.",
    metaDescription: "Free no-vig calculator: remove the sportsbook's margin from any two- or three-way line to get fair odds and true win probabilities in seconds.",
    related: ["vig-calculator", "ev-calculator", "kelly-calculator", "odds-converter"],
  },
  {
    slug: "vig-calculator",
    title: "Vig Calculator — Sportsbook Hold & Juice",
    shortTitle: "Vig Calculator",
    description: "See exactly how much margin a sportsbook is charging on any two- or three-way market.",
    metaDescription: "Free vig calculator: see how much juice a sportsbook charges on any line, as overround and hold, for two-way and three-way markets alike.",
    related: ["no-vig-calculator", "arbitrage-calculator", "odds-converter", "ev-calculator"],
  },
  {
    slug: "ev-calculator",
    title: "EV Calculator — Sports Betting Expected Value",
    shortTitle: "EV Calculator",
    description: "Find the expected value of a bet from your own win probability — in dollars and as a percent.",
    metaDescription: "Free expected value calculator: enter odds and your win probability to see the EV of any bet in dollars and percent, and the break-even win rate.",
    related: ["kelly-calculator", "no-vig-calculator", "betting-odds-calculator", "parlay-calculator"],
  },
  {
    slug: "kelly-calculator",
    title: "Kelly Criterion Calculator — Bet Sizing",
    shortTitle: "Kelly Calculator",
    description: "Size every bet to your edge with full, half, or quarter Kelly — never a negative-EV stake.",
    metaDescription: "Free Kelly criterion calculator: size each bet to your edge with full, half or quarter Kelly and see the stake as a share of your bankroll.",
    related: ["ev-calculator", "no-vig-calculator", "betting-odds-calculator", "hedge-calculator"],
  },
  {
    slug: "arbitrage-calculator",
    title: "Arbitrage Calculator — Sports Betting Arb Finder",
    shortTitle: "Arbitrage Calculator",
    description: "Split a stake across books for an equal payout either way — and know instantly if no arb exists.",
    metaDescription: "Free arbitrage calculator: split your stake across two or three sportsbooks for the same payout on every outcome, and see at once if an arb exists.",
    related: ["hedge-calculator", "vig-calculator", "no-vig-calculator", "bonus-bet-calculator"],
  },
  {
    slug: "round-robin-calculator",
    title: "Round Robin Calculator — Parlay Combinations",
    shortTitle: "Round Robin Calculator",
    description: "Bet every parlay combination of your picks and see the payout for each win/loss scenario.",
    metaDescription: "Free round robin calculator: bet every parlay combination of your picks and see the total stake and the payout for each number of winning legs.",
    related: ["parlay-calculator", "teaser-calculator", "ev-calculator", "betting-odds-calculator"],
  },
  {
    slug: "teaser-calculator",
    title: "Teaser Calculator — Payout & Break-Even",
    shortTitle: "Teaser Calculator",
    description: "Price a teaser from your book's odds and see the win rate each leg needs to break even.",
    metaDescription: "Free teaser calculator: price a 2- to 6-leg teaser at your sportsbook's odds and see the payout plus the win rate each leg needs to break even.",
    related: ["parlay-calculator", "round-robin-calculator", "ev-calculator", "vig-calculator"],
  },
  {
    slug: "profit-boost-calculator",
    title: "Profit Boost Calculator — Odds Boost Payout",
    shortTitle: "Profit Boost Calculator",
    description: "See what a sportsbook profit boost really pays, the effective odds, and the new break-even win rate.",
    metaDescription: "Free profit boost calculator: see what a sportsbook odds boost really pays, the boosted odds, the extra profit and your new break-even win rate.",
    related: ["ev-calculator", "no-vig-calculator", "betting-odds-calculator", "bonus-bet-calculator"],
  },
  {
    slug: "implied-probability-calculator",
    title: "Implied Probability Calculator — Odds to Win %",
    shortTitle: "Implied Probability",
    description: "Turn any odds into the win probability they imply — or turn a probability into fair odds.",
    metaDescription: "Free implied probability calculator: turn American, decimal or fractional odds into win probability, or convert a probability into fair odds.",
    related: ["odds-converter", "no-vig-calculator", "break-even-calculator", "vig-calculator"],
  },
  {
    slug: "break-even-calculator",
    title: "Break-Even Win Rate Calculator — Sports Betting",
    shortTitle: "Break-Even Calculator",
    description: "The win rate you need at any odds, plus profit and ROI for your actual record.",
    metaDescription: "Free break-even calculator: see the win rate you need at any odds, plus your profit and ROI from your actual record of wins, losses and pushes.",
    related: ["implied-probability-calculator", "ev-calculator", "kelly-calculator", "vig-calculator"],
  },
  {
    slug: "spread-to-moneyline-calculator",
    title: "Point Spread Calculator — Spread to Moneyline, NFL & NBA",
    shortTitle: "Spread ↔ Moneyline",
    description: "Estimate the fair moneyline for any NFL or NBA spread, or the spread behind a moneyline.",
    metaDescription: "Spread to moneyline converter: estimate the fair moneyline for any NFL or NBA point spread, or work out the spread implied by a moneyline.",
    related: ["no-vig-calculator", "implied-probability-calculator", "odds-converter", "ev-calculator"],
  },
  {
    slug: "clv-calculator",
    title: "CLV Calculator — Closing Line Value",
    shortTitle: "CLV Calculator",
    description: "Compare the price you got with the closing line to see if you are beating the market.",
    metaDescription: "Free CLV calculator: compare the odds you bet with the closing line to measure your closing line value, with optional no-vig closing prices.",
    related: ["ev-calculator", "no-vig-calculator", "kelly-calculator", "break-even-calculator"],
  },
  {
    slug: "bet-tracker",
    title: "Bet Tracker — Free Sports Betting Tracker & ROI",
    shortTitle: "Bet Tracker",
    description: "Log your bets locally and see profit, ROI, CLV, and results by sport, bet type, and odds range.",
    metaDescription: "Free bet tracker: log your sports bets privately in your browser and see profit, ROI, closing line value and results by sport, bet type and odds.",
    related: ["clv-calculator", "break-even-calculator", "kelly-calculator", "ev-calculator"],
  },
];

export function getCalculator(slug: string): CalculatorMeta | undefined {
  return CALCULATORS.find((calc) => calc.slug === slug);
}
