import { createHash, createHmac } from "crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isScheduledCall } from "../scheduler";

const PATH = "/api/props/build?league=nba";
const URL_ = `https://www.linemath.com${PATH}`;
const NOW = new Date("2026-12-23T12:00:00Z");
const s = NOW.getTime() / 1000;
const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");

function sign(key = "current", claims: Record<string, unknown> = {}, body = "", alg = "HS256") {
  const hash = createHash("sha256").update(body).digest("base64").replace(/\+/g, "-").replace(/\//g, "_");
  const data = `${b64({ alg, typ: "JWT" })}.${b64({ iss: "Upstash", sub: URL_, exp: s + 300, nbf: s, body: hash, ...claims })}`;
  return `${data}.${createHmac("sha256", key).update(data).digest("base64url")}`;
}
const call = (headers: Record<string, string>, body?: string, url = URL_) => isScheduledCall(new Request(url, { method: "POST", headers, body }), NOW);
const signed = (token: string, body?: string, url?: string) => call({ "upstash-signature": token }, body, url);

beforeEach(() => {
  vi.stubEnv("NEWS_INGEST_SECRET", "shh");
  vi.stubEnv("QSTASH_CURRENT_SIGNING_KEY", "current");
  vi.stubEnv("QSTASH_NEXT_SIGNING_KEY", "next");
});
afterEach(() => vi.unstubAllEnvs());

describe("isScheduledCall", () => {
  it("accepts the shared secret and signatures from either key", async () => {
    expect(await call({ "x-news-ingest-secret": "shh" })).toBe(true);
    expect(await signed(sign())).toBe(true);
    expect(await signed(sign("next"))).toBe(true);
    expect(await signed(sign("current", {}, "{}"), "{}")).toBe(true);
  });
  it("rejects missing, forged, expired, early, redirected and altered requests", async () => {
    expect(await call({})).toBe(false);
    expect(await call({ "x-news-ingest-secret": "no" })).toBe(false);
    expect(await signed("junk")).toBe(false);
    expect(await signed(sign("wrong"))).toBe(false);
    expect(await signed(sign("current", { exp: s - 60 }))).toBe(false);
    expect(await signed(sign("current", { nbf: s + 60 }))).toBe(false);
    expect(await signed(sign("current", { iss: "Other" }))).toBe(false);
    expect(await signed(sign("current", {}, "", "none"))).toBe(false);
    expect(await signed(sign(), "changed")).toBe(false);
    expect(await signed(sign(), undefined, URL_.replace("nba", "nhl"))).toBe(false);
  });
  it("rejects everything when nothing is configured", async () => {
    vi.stubEnv("NEWS_INGEST_SECRET", "");
    vi.stubEnv("QSTASH_CURRENT_SIGNING_KEY", "");
    vi.stubEnv("QSTASH_NEXT_SIGNING_KEY", "");
    expect(await call({ "x-news-ingest-secret": "" })).toBe(false);
    expect(await signed(sign(""))).toBe(false);
  });
});
