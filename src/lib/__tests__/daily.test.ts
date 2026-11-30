import { describe, expect, it } from "vitest";
import { dailyNumber, dailyQuestions, dailyStats, parseShareCode, shareCode, shareGrid, DAILY_LENGTH } from "../daily";

describe("daily puzzle", () => {
  it("numbers puzzles by US Eastern day from launch", () => {
    expect(dailyNumber(new Date("2026-11-29T12:00:00Z"))).toBe(1);
    // 11:30 pm Eastern on Nov 29 is still puzzle 1, even though it's Nov 30 in UTC.
    expect(dailyNumber(new Date("2026-11-30T04:30:00Z"))).toBe(1);
    expect(dailyNumber(new Date("2026-11-30T05:30:00Z"))).toBe(2);
  });
  it("is the same puzzle for everyone and differs day to day", () => {
    expect(dailyQuestions(7)).toEqual(dailyQuestions(7));
    expect(dailyQuestions(7).map((q) => q.prompt)).not.toEqual(dailyQuestions(8).map((q) => q.prompt));
    expect(dailyQuestions(3)).toHaveLength(DAILY_LENGTH);
  });
  it("counts streaks and the distribution", () => {
    const r = (s: string) => ({ marks: [...s].map((c) => c === "1") });
    const history = { 1: r("11111"), 2: r("10101"), 4: r("11100"), 5: r("00000") };
    expect(dailyStats(history, 5)).toEqual({ played: 4, current: 2, best: 2, distribution: [1, 0, 0, 2, 0, 1] });
    // Not played yet today: yesterday's streak still stands.
    expect(dailyStats(history, 6).current).toBe(2);
    // Missed a whole day: the streak is gone.
    expect(dailyStats(history, 7).current).toBe(0);
  });
  it("round-trips share codes and draws the grid", () => {
    const marks = [true, true, false, true, true];
    expect(shareGrid(marks)).toBe("🟩🟩⬛🟩🟩");
    expect(parseShareCode(shareCode(12, marks))).toEqual({ n: 12, marks });
    expect(parseShareCode("12-1101")).toBeNull();
    expect(parseShareCode("<script>")).toBeNull();
  });
});
