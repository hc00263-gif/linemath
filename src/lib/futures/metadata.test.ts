import { describe, expect, it } from "vitest";
import { FUTURES_MARKETS } from "@/lib/futures/espn";
import { futuresIndexMetadata, futuresMarketMetadata } from "@/lib/futures/metadata";

const pages = [
  { path: "/futures", meta: futuresIndexMetadata() },
  ...FUTURES_MARKETS.map((m) => ({ path: `/futures/${m.slug}`, meta: futuresMarketMetadata(m) })),
];

describe("championship odds search titles and descriptions", () => {
  it.each(pages)("$path fits in a search result", ({ meta }) => {
    expect(meta.title).toBeTruthy();
    expect(meta.description).toBeTruthy();
    // The root layout's title template adds the suffix.
    expect(`${meta.title} | LineMath`.length).toBeLessThanOrEqual(60);
    expect(String(meta.description).length).toBeLessThanOrEqual(155);
    expect(`${meta.title} ${meta.description}`).not.toContain("—");
  });

  it("gives every page its own title and description", () => {
    expect(new Set(pages.map((p) => p.meta.title)).size).toBe(pages.length);
    expect(new Set(pages.map((p) => p.meta.description)).size).toBe(pages.length);
  });
});
