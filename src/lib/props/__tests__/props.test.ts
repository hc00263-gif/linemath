import { describe, expect, it } from "vitest";
import { STATS, hitRate, median, plausibleRange, readStat } from "../stats";
import { parseGameLog, parseLines, parseRoster } from "../espn";

const nba = (key: string) => STATS.nba.find((s) => s.key === key)!;
const names = ["minutes", "threePointFieldGoalsMade-threePointFieldGoalsAttempted", "totalRebounds", "assists", "blocks", "steals", "points"];

describe("reading game logs", () => {
  it("reads plain, made-attempted, combined and negative numbers", () => {
    const row = ["35", "4-9", "9", "3", "1", "2", "23"];
    expect(readStat(nba("pts"), names, row)).toBe(23);
    expect(readStat(nba("3pm"), names, row)).toBe(4);
    expect(readStat(nba("pra"), names, row)).toBe(35);
    expect(readStat(STATS.nfl.find((s) => s.key === "rushyd")!, ["rushingYards"], ["-3"])).toBe(-3);
    expect(readStat(STATS.nhl.find((s) => s.key === "sv")!, names, row)).toBeNull();
  });
  it("sorts newest first and skips preseason and games not played", () => {
    const log = {
      names,
      events: {
        "1": { gameDate: "2026-12-01T00:00:00Z", atVs: "@", opponent: { abbreviation: "BKN" } },
        "2": { gameDate: "2026-12-05T00:00:00Z", atVs: "vs", opponent: { abbreviation: "BOS" } },
        "3": { gameDate: "2026-12-03T00:00:00Z", atVs: "vs", opponent: { abbreviation: "MIA" } },
        "9": { gameDate: "2026-10-05T00:00:00Z", atVs: "vs", opponent: { abbreviation: "NYK" } },
      },
      seasonTypes: [
        { displayName: "2026-27 Regular Season", categories: [{ events: [
          { eventId: "1", stats: ["30", "1-2", "5", "5", "0", "0", "10"] },
          { eventId: "2", stats: ["30", "1-2", "5", "5", "0", "0", "20"] },
          { eventId: "3", stats: ["0", "0-0", "0", "0", "0", "0", "0"] },
        ] }] },
        { displayName: "2026-27 Preseason", categories: [{ events: [{ eventId: "9", stats: ["20", "0-1", "1", "1", "0", "0", "4"] }] }] },
      ],
    };
    const games = parseGameLog("nba", log);
    expect(games.map((g) => [g.opponent, g.home, g.values.pts])).toEqual([["BOS", true, 20], ["BKN", false, 10]]);
    expect(parseGameLog("nba", null)).toEqual([]);
  });
  it("reads flat and grouped rosters", () => {
    expect(parseRoster({ athletes: [{ id: "7", displayName: "A B" }] }, "WSH")).toEqual([{ id: "7", name: "A B", team: "WSH", position: "" }]);
    expect(parseRoster({ athletes: [{ position: "Centers", items: [{ id: "8", fullName: "C D", position: { abbreviation: "C" } }] }] }, "TB")[0].position).toBe("C");
  });
});

describe("posted lines", () => {
  const item = (name: string, value: string, price: string | null, id = "6583") => ({
    athlete: { $ref: `http://x/athletes/${id}?lang=en` },
    type: { name },
    current: { target: { value } },
    odds: price ? { american: { value: price } } : null,
    lastUpdated: "2026-12-22T22:30Z",
  });
  it("takes the first price as the over and keeps players apart", () => {
    const items = [item("Total Points", "22.5", "-119"), item("Total Points", "22.5", "-107"), item("Total Points", "9.5", "-110", "65"), item("Points Milestones", "25", "+130")];
    expect(parseLines("nba", items, "6583")).toEqual([{ stat: "pts", line: 22.5, over: -119, under: -107, updated: "2026-12-22T22:30Z" }]);
  });
  it("keeps NFL lines that have no price, and drops ambiguous pairs", () => {
    const n = "Total Receptions (incl. overtime)";
    expect(parseLines("nfl", [item(n, "4.5", null), item(n, "4.5", null)], "6583")[0]).toMatchObject({ stat: "rec", over: null, under: null });
    expect(parseLines("nfl", [item(n, "4.5", "-110"), item(n, "5.5", "-110")], "6583")).toEqual([]);
    expect(parseLines("nfl", [item(n, "4.5", "-110")], "6583")).toEqual([]);
  });
});

describe("hit rates", () => {
  it("leaves pushes out of the rate", () => {
    expect(hitRate([25, 20, 18, 30], 20, "over")).toEqual({ games: 4, hits: 2, pushes: 1, rate: 2 / 3 });
    expect(hitRate([25, 20, 18, 30], 20, "under").hits).toBe(1);
    expect(hitRate([20], 20, "over").rate).toBeNull();
  });
  it("gives a wide range for small samples and a tight one for big ones", () => {
    const [lo, hi] = plausibleRange(7, 10)!;
    expect(lo).toBeCloseTo(0.397, 2);
    expect(hi).toBeCloseTo(0.892, 2);
    const big = plausibleRange(700, 1000)!;
    expect(big[1] - big[0]).toBeLessThan(0.06);
    expect(plausibleRange(0, 0)).toBeNull();
  });
  it("finds the median", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});
