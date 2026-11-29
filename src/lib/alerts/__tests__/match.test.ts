import { describe, expect, it } from "vitest";
import { alertableSides, findSide, isTriggered, sideName, targetDecimal } from "../match";
import type { HubGame, HubSide } from "@/lib/hub/types";

const side = (selection: string, point: number | null, books: Record<string, number>): HubSide => {
  const best = Object.entries(books).sort((a, b) => b[1] - a[1])[0];
  return { selection, point, best: { book: best[0], decimal: best[1], american: null }, books };
};
const game: HubGame = {
  id: "g1",
  away: "Bills",
  home: "Chiefs",
  start: "2030-01-01T00:00:00Z",
  markets: {
    h2h: [side("Chiefs", null, { dk: 1.65 }), side("Bills", null, { dk: 2.3 })],
    spreads: [side("Bills", 3, { dk: 1.91 }), side("Chiefs", -3, { dk: 1.91 }), side("Bills", 6.5, { dk: 1.5 }), side("Chiefs", -6.5, { dk: 2.6 })],
    totals: [side("Over", 47.5, { dk: 1.91 }), side("Under", 47.5, { dk: 1.91 })],
  },
  vig: {},
};

describe("alerts", () => {
  it("offers the main moneyline, spread and total sides", () => {
    expect(alertableSides(game).map(sideName)).toEqual(["Bills moneyline", "Chiefs moneyline", "Bills +3", "Chiefs -3", "Over 47.5", "Under 47.5"]);
  });
  it("finds a side at the exact line only", () => {
    expect(findSide(game, { market: "spreads", selection: "Chiefs", point: -3 })?.best.decimal).toBe(1.91);
    expect(findSide(game, { market: "spreads", selection: "Chiefs", point: -3.5 })).toBeUndefined();
    expect(findSide(game, { market: "h2h", selection: "Bills", point: null })?.best.decimal).toBe(2.3);
  });
  it("validates targets and converts them to decimal", () => {
    expect(targetDecimal(150)).toBeCloseTo(2.5, 9);
    expect(targetDecimal(-120)).toBeCloseTo(1.8333, 4);
    expect(targetDecimal(50)).toBeNull();
    expect(targetDecimal(-99)).toBeNull();
    expect(targetDecimal(1.5)).toBeNull();
    expect(targetDecimal(Number.NaN)).toBeNull();
  });
  it("triggers at the target or better", () => {
    expect(isTriggered(2.5, targetDecimal(150)!)).toBe(true);
    expect(isTriggered(2.55, targetDecimal(150)!)).toBe(true);
    expect(isTriggered(2.45, targetDecimal(150)!)).toBe(false);
    expect(isTriggered(1.8333333333, targetDecimal(-120)!)).toBe(true);
  });
});

describe("suggestTarget", () => {
  it("suggests a slightly better American price", async () => {
    const { suggestTarget } = await import("@/components/odds/PriceAlertControl");
    expect(suggestTarget(2.3)).toBe("+140"); // +130 now
    expect(suggestTarget(1.65)).toBe("-135"); // -154 now
    expect(suggestTarget(1.91)).toBe("-100"); // -110 now -> about -101
  });
});
