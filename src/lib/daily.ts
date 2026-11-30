import { buildQuestions, type QuizQuestion } from "./quiz";

/**
 * The Daily Line: five odds questions, the same for everyone on a given US Eastern day, numbered from
 * launch day. Results and streaks live only in the player's browser.
 */

export const DAILY_LENGTH = 5;
/** Puzzle #1 is this US Eastern date. */
export const DAILY_EPOCH = "2026-11-29";

const ET_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });

/** YYYY-MM-DD in US Eastern time. */
export function etDate(d: Date): string {
  return ET_DAY.format(d);
}

const dayIndex = (ymd: string) => Math.round(Date.parse(`${ymd}T12:00:00Z`) / 86_400_000);

/** Puzzle number for a date (1 on launch day). */
export function dailyNumber(d: Date): number {
  return dayIndex(etDate(d)) - dayIndex(DAILY_EPOCH) + 1;
}

/** A well-mixed seed per puzzle so neighboring days don't share questions. */
export function dailySeed(n: number): number {
  let h = 2166136261 ^ n;
  for (let i = 0; i < 4; i++) {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
  }
  return ((h ^ (h >>> 16)) >>> 0) || 1;
}

export function dailyQuestions(n: number): QuizQuestion[] {
  return buildQuestions(dailySeed(n), DAILY_LENGTH);
}

export interface DailyResult {
  /** One entry per question: true when answered correctly. */
  marks: boolean[];
}

export type DailyHistory = Record<number, DailyResult>;

export interface DailyStats {
  played: number;
  current: number;
  best: number;
  /** How many puzzles finished with 0..5 correct. */
  distribution: number[];
}

const scoreOf = (r: DailyResult) => r.marks.filter(Boolean).length;

/** Streaks count consecutive days played; today's streak survives until today's puzzle is missed. */
export function dailyStats(history: DailyHistory, today: number): DailyStats {
  const days = Object.keys(history).map(Number).filter((n) => Number.isInteger(n) && n <= today).sort((a, b) => a - b);
  const distribution = Array.from({ length: DAILY_LENGTH + 1 }, () => 0);
  for (const n of days) distribution[Math.min(DAILY_LENGTH, scoreOf(history[n]))]++;
  let best = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && days[i] === days[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  let current = 0;
  let cursor = history[today] ? today : today - 1;
  while (history[cursor]) {
    current++;
    cursor--;
  }
  return { played: days.length, current, best, distribution };
}

/** Squares for the share text, e.g. "🟩🟩⬛🟩🟩". */
export function shareGrid(marks: boolean[]): string {
  return marks.map((m) => (m ? "🟩" : "⬛")).join("");
}

/** The share code "12-11011": puzzle number and one digit per question. */
export function shareCode(n: number, marks: boolean[]): string {
  return `${n}-${marks.map((m) => (m ? 1 : 0)).join("")}`;
}

export function parseShareCode(code: string): { n: number; marks: boolean[] } | null {
  const m = /^(\d{1,5})-([01]{5})$/.exec(code);
  if (!m) return null;
  return { n: Number(m[1]), marks: [...m[2]].map((c) => c === "1") };
}

export function dailyRating(score: number): string {
  return ["Rough day", "Warming up", "Getting there", "Solid", "Sharp", "Perfect line"][Math.max(0, Math.min(DAILY_LENGTH, score))];
}
