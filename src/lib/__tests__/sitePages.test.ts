import { describe, expect, it } from "vitest";
import { CORE_PAGES } from "../sitePages";
import { isBotAgent, isUsageEvent, toolForPath } from "../usage/events";

describe("indexed pages", () => {
  it("stays short, unique and free of long-tail pages", () => {
    expect(new Set(CORE_PAGES).size).toBe(CORE_PAGES.length);
    expect(CORE_PAGES.length).toBeLessThanOrEqual(55);
    expect(CORE_PAGES).toContain("/prop-checker");
    expect(CORE_PAGES.some((p) => /^\/(odds|teams)\/|-vs-\w+-.*\d{4}-/.test(p))).toBe(false);
  });
});

describe("usage events", () => {
  it("accepts only known names", () => {
    expect(isUsageEvent("parlay-calculator")).toBe(true);
    expect(isUsageEvent("engaged")).toBe(true);
    expect(isUsageEvent("<script>")).toBe(false);
    expect(isUsageEvent(undefined)).toBe(false);
  });
  it("maps paths to tools", () => {
    expect(toolForPath("/best-odds/nfl")).toBe("best-odds");
    expect(toolForPath("/guides/what-is-vig")).toBeNull();
    expect(toolForPath("/")).toBeNull();
  });
  it("filters bots", () => {
    expect(isBotAgent("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isBotAgent(null)).toBe(true);
    expect(isBotAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile Safari/604.1")).toBe(false);
  });
});
