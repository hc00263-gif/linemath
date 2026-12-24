import { afterEach, describe, expect, it, vi } from "vitest";
import { alertable, BATCH_SIZE, classifyItems, parseClassifications, pickUnsorted } from "../classify";
import type { NewsItem } from "../types";

describe("parseClassifications", () => {
  it("parses a clean JSON array", () => {
    const raw = '[{"id":"abc","isMajor":true,"summary":"Star player injured"}]';
    expect(parseClassifications(raw)).toEqual([{ id: "abc", isMajor: true, summary: "Star player injured" }]);
  });

  it("extracts a JSON array wrapped in prose or code fences", () => {
    const raw = 'Here you go:\n```json\n[{"id":"1","isMajor":false,"summary":""}]\n```\nHope that helps.';
    expect(parseClassifications(raw)).toEqual([{ id: "1", isMajor: false, summary: "" }]);
  });

  it("returns an empty array when no JSON array is present", () => {
    expect(parseClassifications("no json here")).toEqual([]);
  });

  it("drops malformed entries missing required fields", () => {
    const raw = '[{"id":"1"},{"id":"2","isMajor":true,"summary":"ok"}]';
    expect(parseClassifications(raw)).toEqual([{ id: "2", isMajor: true, summary: "ok" }]);
  });

  it("returns an empty array for invalid JSON", () => {
    expect(parseClassifications("[{not valid json}]")).toEqual([]);
  });
});

const NOW = Date.parse("2026-12-23T12:00:00Z");
const story = (id: string, hoursAgo: number, extra: Partial<NewsItem> = {}): NewsItem => {
  const at = new Date(NOW - hoursAgo * 3_600_000).toISOString();
  return { id, sport: "nfl", source: "x", title: `t-${id}`, link: "https://x", publishedAt: at, ingestedAt: at, ...extra };
};

describe("pickUnsorted", () => {
  it("retries recent unsorted stories and leaves sorted and day-old ones alone", () => {
    const stored = [story("failed", 5), story("done", 5, { isMajor: false }), story("old", 25), story("new", 0)];
    expect(pickUnsorted([story("new", 0)], stored, NOW).map((i) => i.id)).toEqual(["new", "failed"]);
  });
  it("caps one run at a single batch, newest first", () => {
    const picked = pickUnsorted([], Array.from({ length: 40 }, (_, i) => story(String(i), i / 10)), NOW);
    expect(picked).toHaveLength(BATCH_SIZE);
    expect(picked[0].id).toBe("0");
  });
});

it("only alerts for stories from the last three hours", () => {
  expect(alertable([story("a", 1), story("b", 4)], NOW).map((i) => i.id)).toEqual(["a"]);
});

describe("classifyItems", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });
  const reply = (content: string) => new Response(JSON.stringify({ model: "m", choices: [{ message: { content } }] }));

  it("moves to the next model after a failure and returns only answered stories", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("timeout"))
      .mockResolvedValueOnce(reply('[{"id":2,"isMajor":true,"summary":"Trade"}]'));
    vi.stubGlobal("fetch", fetchMock);
    const result = await classifyItems([story("a", 0), story("b", 0)]);
    expect(result).toMatchObject([{ id: "b", isMajor: true, summary: "Trade" }]);
    const [first, second] = fetchMock.mock.calls.map((c) => JSON.parse(c[1].body).models[0]);
    expect(first).not.toBe(second);
  });

  it("returns nothing, without throwing, when every attempt fails", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "test");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => reply("sorry")));
    expect(await classifyItems([story("a", 0)])).toEqual([]);
  });
});
