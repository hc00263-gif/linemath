import { describe, expect, it } from "vitest";
import { parlayHref, toAmerican } from "../slip";

describe("slip", () => {
  it("converts decimal to American", () => {
    expect(toAmerican(2.3)).toBe(130);
    expect(toAmerican(1.91)).toBe(-110);
    expect(toAmerican(2)).toBe(100);
  });
  it("builds a parlay calculator link with encoded plus signs", () => {
    const href = parlayHref([
      { key: "a", label: "A", matchup: "", gamePath: "", decimal: 2.3, book: "dk" },
      { key: "b", label: "B", matchup: "", gamePath: "", decimal: 1.91, book: "fd" },
    ]);
    expect(href).toBe("/parlay-calculator?legs=%2B130%2C-110&stake=10&fmt=american");
    expect(new URLSearchParams(href.split("?")[1]).get("legs")).toBe("+130,-110");
  });
});
