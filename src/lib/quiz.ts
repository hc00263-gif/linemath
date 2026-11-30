import { americanToDecimal, decimalToAmerican } from "./odds/convert";
import { formatAmerican } from "./odds/format";

export interface QuizQuestion {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  /** Where to learn more. */
  learnHref: string;
}

/** Small deterministic PRNG so a quiz can be replayed from its seed. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 1_000_000) / 1_000_000;
  };
}

const pick = <T,>(r: () => number, list: T[]): T => list[Math.floor(r() * list.length)];

function shuffle<T>(r: () => number, list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Builds a question from a correct option and distractors; options are de-duplicated and shuffled. */
function make(r: () => number, prompt: string, correct: string, distractors: string[], explanation: string, learnHref: string): QuizQuestion {
  const unique = [...new Set(distractors.filter((d) => d !== correct))].slice(0, 3);
  const options = shuffle(r, [correct, ...unique]);
  return { prompt, options, answer: options.indexOf(correct), explanation, learnHref };
}

const pct = (x: number) => `${x.toFixed(1)}%`;
const money = (x: number) => `$${x.toFixed(2)}`;

const FAVORITES = [-120, -130, -140, -150, -160, -175, -200, -250, -300];
const DOGS = [110, 120, 130, 150, 175, 200, 250, 300];

type Gen = (r: () => number) => QuizQuestion;

const GENERATORS: Gen[] = [
  // Implied probability of a favorite
  (r) => {
    const a = pick(r, FAVORITES);
    const p = 100 / americanToDecimal(a);
    return make(r, `What win probability do ${formatAmerican(a)} odds imply?`, pct(p), [pct(100 - p), pct(Math.abs(a) / 10), pct(p - 8), pct(p + 7)],
      `Implied probability = 1 / decimal odds. ${formatAmerican(a)} is ${americanToDecimal(a).toFixed(3)} in decimal, so ${pct(p)}.`, "/guides/how-to-read-american-odds");
  },
  // Profit on an underdog
  (r) => {
    const a = pick(r, DOGS);
    const stake = pick(r, [20, 50, 100]);
    const profit = (stake * a) / 100;
    return make(r, `You bet ${money(stake)} at ${formatAmerican(a)} and win. What is your profit?`, money(profit), [money(profit + stake), money(stake * 100 / a), money(profit / 2)],
      `Positive American odds show the profit on a $100 stake, so ${money(stake)} at ${formatAmerican(a)} profits ${money(profit)} (plus your stake back).`, "/betting-odds-calculator");
  },
  // Stake needed on a favorite
  (r) => {
    const a = pick(r, FAVORITES);
    return make(r, `How much do you need to bet at ${formatAmerican(a)} to win $100 profit?`, money(Math.abs(a)), [money(100), money(10000 / Math.abs(a)), money(Math.abs(a) + 100)],
      `Negative American odds show the stake needed to win $100, so ${formatAmerican(a)} means risking ${money(Math.abs(a))}.`, "/guides/how-to-read-american-odds");
  },
  // Decimal to American
  (r) => {
    const d = pick(r, [1.5, 1.8, 2.2, 2.5, 3, 4]);
    const a = decimalToAmerican(d);
    const wrong = d >= 2 ? [formatAmerican(-Math.round(100 / (d - 1))), formatAmerican(Math.round(d * 100)), formatAmerican(Math.round((d - 1) * 10) * 10 + 50)] : [formatAmerican(Math.round(100 / (d - 1))), formatAmerican(-Math.round(d * 100)), formatAmerican(Math.round(-100 / (d - 1)) - 50)];
    return make(r, `What is decimal ${d.toFixed(2)} in American odds?`, formatAmerican(a), wrong,
      d >= 2 ? `At 2.00 or more, American = (decimal − 1) × 100 = ${formatAmerican(a)}.` : `Under 2.00, American = −100 / (decimal − 1) = ${formatAmerican(a)}.`, "/odds-converter");
  },
  // Break-even at -110
  (r) =>
    make(r, "At standard -110 juice, what win rate do you need to break even?", "52.4%", ["50.0%", "55.0%", "47.6%"],
      "You risk $110 to win $100, so you need 110 / 210 = 52.4% wins just to break even.", "/break-even-calculator"),
  // Two-leg parlay
  (r) => {
    const legs = pick(r, [2, 3]);
    const d = Math.pow(americanToDecimal(-110), legs);
    return make(r, `What does a ${legs}-leg parlay of -110 legs pay, roughly?`, formatAmerican(decimalToAmerican(d)), [formatAmerican(legs * 100), formatAmerican(-110 * legs), formatAmerican(decimalToAmerican(d) + 150)],
      `Parlay odds multiply: 1.909^${legs} = ${d.toFixed(2)} in decimal, which is ${formatAmerican(decimalToAmerican(d))}.`, "/guides/how-parlays-are-priced");
  },
  // Hold
  (r) =>
    make(r, "A market is -110 on both sides. Roughly how much does the sportsbook hold?", "4.5%", ["10%", "1.1%", "0%"],
      "Each side implies 52.38%, together 104.76%. As a share of the money wagered that is a 4.5% hold.", "/guides/what-is-vig"),
  // Concept: push
  (r) =>
    make(r, "A team is -3 and wins by exactly 3. What happens to a spread bet on them?", "It's a push: the stake is refunded", ["It wins", "It loses", "It's paid at half odds"],
      "Landing exactly on a whole-number spread is a push, and the stake comes back.", "/guides/how-to-read-point-spreads"),
  // Concept: no-vig
  (r) =>
    make(r, "What does a no-vig (fair) price remove?", "The sportsbook's margin", ["The favorite's edge", "Pushes and ties", "Taxes on winnings"],
      "No-vig odds strip the margin out so the implied probabilities add up to exactly 100%.", "/no-vig-calculator"),
  // Concept: CLV
  (r) =>
    make(r, "You bet +120 and the line closes at +100. What does that say about your bet?", "You beat the closing line", ["You lost value", "Nothing, only the result matters", "The bet will win"],
      "Getting a better price than the close (positive CLV) is the strongest short-term sign of a good bet.", "/guides/what-is-closing-line-value"),
  // Concept: hedge
  (r) =>
    make(r, "Your futures ticket is alive in the final. Betting the other side to guarantee profit is called…", "Hedging", ["Teasing", "Middling", "Buying points"],
      "A hedge bets against your own position so you profit whichever side wins.", "/guides/what-is-hedging"),
  // Concept: bonus bet
  (r) =>
    make(r, "Why do bonus bets usually go on underdogs?", "The stake isn't returned, so long odds keep more value", ["Underdogs win more often", "Books require it", "Favorites can't be bet with bonus bets"],
      "A bonus bet pays only profit, so a +300 bet keeps far more of its value than a -200 one.", "/guides/how-to-use-bonus-bets"),
];

export const QUIZ_LENGTH = 10;

/** `count` questions from different generators, reproducible from `seed`. */
export function buildQuestions(seed: number, count: number): QuizQuestion[] {
  const r = rng(seed);
  return shuffle(r, GENERATORS)
    .slice(0, count)
    .map((g) => g(r));
}

/** A 10-question quiz: a random mix of generated and concept questions, reproducible from `seed`. */
export function buildQuiz(seed: number): QuizQuestion[] {
  return buildQuestions(seed, QUIZ_LENGTH);
}

export function quizRating(score: number): string {
  if (score >= 10) return "Sharp";
  if (score >= 8) return "Line shopper";
  if (score >= 6) return "Square with potential";
  if (score >= 4) return "Weekend bettor";
  return "Just here for the parlays";
}
