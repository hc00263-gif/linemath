import { describe, expect, it } from "vitest";
import { fairLine, findGame, findTeam, gameSlug, gamesForTeam, listTeams, mainLine, slugify, upcomingGames } from "../games";
import type { HubBoard, HubGame, HubSide } from "../types";

const side = (selection: string, point: number | null, books: Record<string, number>): HubSide => {
  const best = Object.entries(books).sort((a, b) => b[1] - a[1])[0];
  return { selection, point, best: { book: best[0], decimal: best[1], american: null }, books };
};

const game: HubGame = {
  id: "g1",
  away: "Buffalo Bills",
  home: "Kansas City Chiefs",
  start: "2026-11-16T01:20:00Z", // 8:20 PM ET on Nov 15
  markets: {
    h2h: [side("Kansas City Chiefs", null, { dk: 1.65, fd: 1.67 }), side("Buffalo Bills", null, { dk: 2.3, fd: 2.25 })],
    spreads: [
      side("Buffalo Bills", 3, { dk: 1.91, fd: 1.91, mgm: 1.9 }),
      side("Kansas City Chiefs", -3, { dk: 1.91, fd: 1.91, mgm: 1.92 }),
      side("Buffalo Bills", 6.5, { dk: 1.5 }),
      side("Kansas City Chiefs", -6.5, { dk: 2.6 }),
    ],
    totals: [side("Under", 47.5, { dk: 1.91, fd: 1.9 }), side("Over", 47.5, { dk: 1.91, fd: 1.92 })],
  },
  vig: {},
};
const board: HubBoard = { league: "nfl", updated: "2026-11-15T12:00:00Z", games: [game] };
const NOW = new Date("2026-11-15T15:00:00Z");

describe("slugs", () => {
  it("slugifies names, folding accents and symbols", () => {
    expect(slugify("Kansas City Chiefs")).toBe("kansas-city-chiefs");
    expect(slugify("Atlético Madrid")).toBe("atletico-madrid");
    expect(slugify("Brighton & Hove Albion")).toBe("brighton-and-hove-albion");
    expect(slugify("St. Louis Blues")).toBe("st-louis-blues");
  });
  it("builds game slugs on the US Eastern date and finds them again", () => {
    expect(gameSlug(game)).toBe("buffalo-bills-vs-kansas-city-chiefs-2026-11-15");
    expect(findGame(board, "buffalo-bills-vs-kansas-city-chiefs-2026-11-15")?.id).toBe("g1");
    expect(findGame(board, "nope")).toBeUndefined();
  });
});

describe("teams", () => {
  it("lists teams without the draw outcome and finds them by slug", () => {
    expect(listTeams(board).map((t) => t.slug)).toEqual(["buffalo-bills", "kansas-city-chiefs"]);
    expect(findTeam(board, "kansas-city-chiefs")?.name).toBe("Kansas City Chiefs");
    expect(gamesForTeam([game], "Buffalo Bills")).toHaveLength(1);
    expect(gamesForTeam([game], "Miami Dolphins")).toHaveLength(0);
  });
  it("only keeps unstarted games from fresh boards", () => {
    expect(upcomingGames(board, NOW)).toHaveLength(1);
    expect(upcomingGames(board, new Date("2026-11-16T02:00:00Z"))).toHaveLength(0);
    expect(upcomingGames({ ...board, updated: "2026-11-10T00:00:00Z" }, NOW)).toHaveLength(0);
  });
});

describe("mainLine", () => {
  it("orders the moneyline away first", () => {
    expect(mainLine(game, "h2h").map((s) => s.selection)).toEqual(["Buffalo Bills", "Kansas City Chiefs"]);
  });
  it("picks the spread priced by the most books, away side first", () => {
    expect(mainLine(game, "spreads").map((s) => `${s.selection} ${s.point}`)).toEqual(["Buffalo Bills 3", "Kansas City Chiefs -3"]);
  });
  it("puts Over before Under", () => {
    expect(mainLine(game, "totals").map((s) => s.selection)).toEqual(["Over", "Under"]);
  });
});

describe("fairLine", () => {
  it("devigs the consensus price when Pinnacle is missing", () => {
    const fair = fairLine("h2h", mainLine(game, "h2h"))!;
    expect(fair.source).toBe("consensus");
    expect(fair.probabilities.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    expect(fair.probabilities[1]).toBeGreaterThan(fair.probabilities[0]); // the favorite
  });
  it("prefers Pinnacle when it prices every side", () => {
    const sides = [side("A", null, { pinnacle: 2.0, dk: 1.8 }), side("B", null, { pinnacle: 1.9, dk: 2.1 })];
    const fair = fairLine("h2h", sides)!;
    expect(fair.source).toBe("pinnacle");
    const total = 1 / 2.0 + 1 / 1.9;
    expect(fair.probabilities[0]).toBeCloseTo(1 / 2.0 / total, 9);
  });
  it("returns null for an incomplete market", () => {
    expect(fairLine("h2h", [side("A", null, { dk: 2 })])).toBeNull();
  });
});

describe("gameSummary", () => {
  it("describes the favorite, spread, total and book count", async () => {
    const { gameSummary } = await import("../games");
    const text = gameSummary(game);
    expect(text).toContain("Kansas City Chiefs are the moneyline favorite, best available at -149");
    expect(text).toContain("Buffalo Bills as high as +130");
    expect(text).toContain("main spread is Kansas City Chiefs -3");
    expect(text).toContain("total sits at 47.5");
    expect(text).toContain("3 sportsbooks");
  });
});
