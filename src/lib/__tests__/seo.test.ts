import { describe, expect, it } from "vitest";
import { ogImagePath, pageMetadata } from "../seo";
import { serializeJsonLd } from "@/components/layout/Schema";

describe("ogImagePath", () => {
  it("maps page paths to share-card routes", () => {
    expect(ogImagePath("/")).toBe("/og/home");
    expect(ogImagePath("/parlay-calculator")).toBe("/og/parlay-calculator");
    expect(ogImagePath("/best-odds/nfl/a-vs-b-2026-11-30/")).toBe("/og/best-odds/nfl/a-vs-b-2026-11-30");
  });
  it("is attached to Open Graph and Twitter metadata", () => {
    const m = pageMetadata({ title: "T", description: "D", path: "/ev-calculator" });
    expect(JSON.stringify(m.openGraph)).toContain("/og/ev-calculator");
    expect(JSON.stringify(m.twitter)).toContain("/og/ev-calculator");
  });
});

describe("serializeJsonLd", () => {
  it("escapes < so feed text cannot close the script tag", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
  });
});
