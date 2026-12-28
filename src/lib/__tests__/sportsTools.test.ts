import { describe, expect, it } from "vitest";
import { GET as llmsTxt } from "@/app/llms.txt/route";
import { CORE_PAGES } from "../sitePages";
import { usingMockGames } from "../sports";
import { getSportsTool, getVisibleSportsTools, SPORTS_TOOLS } from "../sportsTools";

const DEMO = ["calendar", "matches"];
const DEMO_LINK = /\/(calendar|matches)\b/;

describe("demo game pages", () => {
  it.runIf(usingMockGames())("stay out of the menu and home page list while games are mock", () => {
    const slugs = SPORTS_TOOLS.map((t) => t.slug);
    for (const slug of DEMO) expect(slugs).not.toContain(slug);
    expect(slugs).toEqual(expect.arrayContaining(["prop-checker", "best-odds", "players", "news"]));
  });

  it.runIf(usingMockGames())("are not listed in the sitemap or llms.txt", async () => {
    expect(CORE_PAGES.filter((p) => DEMO_LINK.test(p))).toEqual([]);
    expect(await llmsTxt().text()).not.toMatch(DEMO_LINK);
  });

  it("still resolve when opened directly", () => {
    for (const slug of DEMO) expect(getSportsTool(slug)?.slug).toBe(slug);
  });

  it("come back once games are real", () => {
    expect(getVisibleSportsTools(false).map((t) => t.slug)).toEqual(expect.arrayContaining(DEMO));
  });
});
