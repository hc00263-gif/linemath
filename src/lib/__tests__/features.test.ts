import { describe, expect, it } from "vitest";
import { sameLines, snapshotGame } from "../hub/history";
import { buildRows, parseAmerican } from "../futures/espn";
import { seasonLabel } from "../futures/labels";
import { FUTURES_MARKETS } from "../futures/espn";
import { checkLeagueName, newLeagueCode, normalizeCode } from "../pickem/leagues";
import type { HubGame } from "../hub/types";

const side = (selection: string, point: number | null, books: Record<string, number>) => {
  const [book, decimal] = Object.entries(books).sort((a, b) => b[1] - a[1])[0];
  return { selection, point, best: { book, decimal, american: null }, books };
};

const game: HubGame = {
  id: 1,
  home: "Kansas City Chiefs",
  away: "Buffalo Bills",
  start: "2026-12-01T01:20:00Z",
  markets: {
    h2h: [side("Kansas City Chiefs", null, { draftkings: 1.65, pinnacle: 1.68 }), side("Buffalo Bills", null, { draftkings: 2.3, pinnacle: 2.32 })],
    spreads: [side("Buffalo Bills", 3, { draftkings: 1.91 }), side("Kansas City Chiefs", -3, { draftkings: 1.93 })],
    totals: [side("Over", 47.5, { draftkings: 1.91 }), side("Under", 47.5, { draftkings: 1.9 })],
  },
  vig: {},
};

describe("line history snapshots", () => {
  it("keeps best prices, fair chances, the home spread and the total", () => {
    const s = snapshotGame(game, "2026-11-30T12:00:00Z");
    expect(s.ml).toEqual({ "Kansas City Chiefs": 1.68, "Buffalo Bills": 2.32 });
    expect(s.fair!["Kansas City Chiefs"] + s.fair!["Buffalo Bills"]).toBeCloseTo(1, 3);
    expect(s.fair!["Kansas City Chiefs"]).toBeGreaterThan(0.5);
    expect(s.sp).toEqual({ point: -3, decimal: 1.93 });
    expect(s.tot).toEqual({ point: 47.5, over: 1.91, under: 1.9 });
  });
  it("ignores the timestamp when deciding whether anything moved", () => {
    const a = snapshotGame(game, "2026-11-30T12:00:00Z");
    expect(sameLines(a, { ...a, t: "2026-11-30T13:00:00Z" })).toBe(true);
    expect(sameLines(a, { ...a, tot: { point: 48, over: 1.91, under: 1.9 } })).toBe(false);
  });
});

describe("futures maths", () => {
  it("parses American prices", () => {
    expect(parseAmerican("+300")).toBe(300);
    expect(parseAmerican("-150")).toBe(-150);
    expect(parseAmerican("EVEN")).toBe(100);
    expect(parseAmerican("50")).toBeNull();
    expect(parseAmerican("junk")).toBeNull();
  });
  it("orders favorites first and spreads the margin so fair chances add to 100%", () => {
    const { rows, overround } = buildRows([
      { team: "B", american: 300 },
      { team: "A", american: 100 },
      { team: "C", american: 300 },
    ]);
    expect(rows.map((r) => r.team)).toEqual(["A", "B", "C"]);
    expect(overround).toBeCloseTo(0.5 + 0.25 + 0.25 - 1, 6);
    expect(rows.reduce((s, r) => s + r.fair, 0)).toBeCloseTo(1, 9);
  });
  it("labels split seasons", () => {
    const nba = FUTURES_MARKETS.find((m) => m.league === "nba")!;
    const nfl = FUTURES_MARKETS.find((m) => m.league === "nfl")!;
    expect(seasonLabel(nba, 2027)).toBe("2026–27");
    expect(seasonLabel(nfl, 2026)).toBe("2026");
  });
});

describe("league codes and names", () => {
  it("makes readable six-character codes and normalises what people type", () => {
    const code = newLeagueCode();
    expect(code).toMatch(/^[A-HJ-KM-NP-Z2-9]{6}$/);
    expect(normalizeCode(` ${code.toLowerCase()} `)).toBe(code);
    expect(normalizeCode("ABC")).toBeNull();
    expect(normalizeCode("O0IL1X")).toBeNull();
  });
  it("accepts friendly names and refuses links, slurs and impersonation", () => {
    expect(checkLeagueName("Office Sharps")).toEqual({ ok: true, name: "Office Sharps" });
    expect(checkLeagueName("  Dad's   Picks!  ")).toEqual({ ok: true, name: "Dad's Picks!" });
    expect(checkLeagueName("ab").ok).toBe(false);
    expect(checkLeagueName("visit spam.com").ok).toBe(false);
    expect(checkLeagueName("LineMath Official").ok).toBe(false);
    expect(checkLeagueName("<script>").ok).toBe(false);
  });
});
