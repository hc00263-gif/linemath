import { describe, expect, it } from "vitest";
import { resultCard } from "../shareCards";

const q = (s: string) => new URLSearchParams(s);

describe("resultCard", () => {
  it("summarises a parlay from parsed numbers", () => {
    const card = resultCard("parlay-calculator", q("legs=-110,-110,-110&stake=10&fmt=american"))!;
    expect(card.title).toBe("3-leg parlay");
    expect(card.stat).toBe("+596");
    expect(card.subtitle).toContain("$10.00 pays $69.58");
  });
  it("leaves pushed legs out", () => {
    const card = resultCard("parlay-calculator", q("legs=-110,%2B150,-110&push=0,1,0&stake=10"))!;
    expect(card.title).toBe("2-leg parlay");
    expect(card.stat).toBe("+264");
  });
  it("rejects junk instead of echoing it", () => {
    expect(resultCard("parlay-calculator", q("legs=hello,world"))).toBeNull();
    expect(resultCard("parlay-calculator", q("legs=-110"))).toBeNull();
    expect(resultCard("betting-odds-calculator", q("odds=<script>"))).toBeNull();
    expect(resultCard("betting-odds-calculator", q("odds=-110&stake=99999999"))).toBeNull();
  });
  it("summarises a single bet", () => {
    const card = resultCard("betting-odds-calculator", q("odds=%2B150&stake=100&fmt=american"))!;
    expect(card.stat).toBe("$250.00");
    expect(card.subtitle).toContain("Profit $150.00");
  });
});
