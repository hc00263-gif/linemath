import { describe, expect, it } from "vitest";
import { bestSide, breakEven, chooseTest, gradePick, rowsFor, sortRows, totals, type SheetRow, type TestPick } from "../sheet";
import { buildDefense, csvCells } from "../defense";
import { etClock, pool } from "../build";

const game = { id: "e1", matchup: "A at B", start: "2026-12-23T00:00:00Z" };
const log = (values: number[]) => values.map((pts, i) => ({ event: `x${i}`, date: `2026-12-${10 + i}`, opponent: "BOS", home: true, values: { pts } }));
const row = (over: Partial<SheetRow>): SheetRow => ({ id: "1", name: "P", team: "T", event: "e1", matchup: "", start: game.start, stat: "pts", line: 20.5, over: -110, under: -110, l5: [3, 2], l10: [6, 4], season: [12, 8], ...over });

describe("sheet rows", () => {
  it("counts windows from the newest game and drops thin samples", () => {
    const line = { stat: "pts", line: 20, over: -110, under: -110, updated: null };
    const values = [25, 25, 25, 10, 20, 10, 10, 10, 10, 10, 30, 30];
    const [r] = rowsFor("nba", { id: "1", name: "P", team: "T" }, game, [line], log(values));
    expect([r.l5, r.l10, r.season]).toEqual([[3, 1], [3, 6], [5, 6]]);
    expect(rowsFor("nba", { id: "1", name: "P", team: "T" }, game, [line], log(values.slice(0, 9)))).toEqual([]);
  });
  it("judges a side by its price, not its raw hit rate", () => {
    expect(breakEven(-110)).toBeCloseTo(0.5238, 4);
    expect(breakEven(150)).toBe(0.4);
    const r = row({ over: -400, under: 300, season: [14, 6] });
    expect(bestSide(r)).toMatchObject({ side: "under", rate: 0.3 });
    expect(bestSide(row({ over: null, under: null, season: [5, 15] }))).toMatchObject({ side: "under", gap: null });
    expect(sortRows([row({ name: "low" }), row({ name: "high", season: [18, 2] })])[0].name).toBe("high");
  });
});

describe("the daily test", () => {
  const now = new Date("2026-12-22T20:00:00Z");
  it("takes one priced pick per player from games still to come", () => {
    const picks = chooseTest([row({}), row({ stat: "reb" }), row({ id: "2", over: null, under: null }), row({ id: "3", start: "2026-12-22T19:00:00Z" }), row({ id: "4", over: -400, under: 300, season: [1, 19] })], now);
    expect(picks.map((p) => p.id)).toEqual(["1"]);
  });
  it("grades wins, losses, pushes and no-shows, and never regrades", () => {
    const pick: TestPick = { id: "1", name: "P", event: "e1", start: game.start, stat: "pts", line: 20, side: "under", price: -110 };
    const played = (pts: number) => [{ event: "e1", date: "", opponent: "", home: true, values: { pts } }];
    const later = new Date("2026-12-23T06:00:00Z");
    expect(gradePick(pick, played(12), later)).toMatchObject({ result: "win", actual: 12 });
    expect(gradePick(pick, played(25), later).result).toBe("loss");
    expect(gradePick(pick, played(20), later).result).toBe("push");
    expect(gradePick(pick, [], later).result).toBeUndefined();
    expect(gradePick(pick, [], new Date("2026-12-25T06:00:00Z")).result).toBe("void");
    expect(gradePick({ ...pick, result: "loss" }, played(12), later).result).toBe("loss");
  });
  it("adds up units at the real prices", () => {
    const p = (price: number, result: TestPick["result"]): TestPick => ({ id: "1", name: "", event: "", start: "", stat: "pts", line: 1, side: "over", price, result });
    const t = totals([p(-110, "win"), p(150, "win"), p(-110, "loss"), p(-110, "push"), p(-110, "void")]);
    expect(t).toMatchObject({ wins: 2, losses: 1, pushes: 1 });
    expect(t.units).toBeCloseTo(0.909 + 1.5 - 1, 2);
    expect(totals([]).need).toBeNull();
  });
});

describe("NFL defense table", () => {
  it("averages what each defense allowed per game", () => {
    const csv = [
      "position,opponent_team,week,season_type,headshot_url,passing_yards,passing_tds,rushing_yards,receiving_yards,receptions,rushing_tds,receiving_tds",
      'WR,DAL,1,REG,"a,b",0,0,0,100,7,0,1',
      "WR,DAL,1,REG,x,0,0,0,20,3,0,0",
      "WR,DAL,2,REG,x,0,0,0,60,5,0,0",
      "WR,PHI,1,REG,x,0,0,0,30,2,0,0",
      "WR,PHI,19,POST,x,0,0,0,300,20,0,0",
    ].join("\n");
    const t = buildDefense(csv, 2026, "now")!;
    expect(t.week).toBe(2);
    expect(t.positions.WR).toEqual([
      { team: "DAL", games: 2, values: { recyd: 90, rec: 7.5, td: 0.5 } },
      { team: "PHI", games: 1, values: { recyd: 30, rec: 2, td: 0 } },
    ]);
    expect(buildDefense("nope", 2026, "now")).toBeNull();
    expect(csvCells('a,"b,""c""",d')).toEqual(["a", 'b,"c"', "d"]);
  });
});

describe("helpers", () => {
  it("reads the Eastern clock and keeps pool order", async () => {
    expect(etClock(new Date("2026-12-23T04:30:00Z"))).toEqual({ day: "2026-12-22", hour: 23 });
    expect(await pool([3, 1, 2], 2, async (n) => n * 2)).toEqual([6, 2, 4]);
  });
});
