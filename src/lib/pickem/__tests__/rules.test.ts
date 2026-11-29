import { describe, expect, it } from "vitest";
import { checkNickname, pickPoints, previousWeekId, weekId, weekLabel } from "../rules";

describe("weeks", () => {
  it("starts each week on Monday, US Eastern", () => {
    expect(weekId(new Date("2026-11-30T15:00:00Z"))).toBe("2026-11-30"); // Monday
    expect(weekId(new Date("2026-12-06T23:00:00Z"))).toBe("2026-11-30"); // Sunday 6 PM ET
    expect(weekId(new Date("2026-12-07T03:00:00Z"))).toBe("2026-11-30"); // still Sunday 10 PM ET
    expect(weekId(new Date("2026-12-07T06:00:00Z"))).toBe("2026-12-07"); // Monday 1 AM ET
  });
  it("steps back a week and labels the range", () => {
    expect(previousWeekId("2026-11-30")).toBe("2026-11-23");
    expect(previousWeekId("2027-01-04")).toBe("2026-12-28");
    expect(weekLabel("2026-11-30")).toBe("Nov 30 – Dec 6");
  });
});

describe("pickPoints", () => {
  it("scores a correct pick as the profit on $10", () => {
    expect(pickPoints(2.0)).toBe(10);
    expect(pickPoints(1.5)).toBe(5);
    expect(pickPoints(3.25)).toBe(22.5);
    expect(pickPoints(1.909)).toBe(9.09);
  });
});

describe("checkNickname", () => {
  it("accepts ordinary nicknames and normalises spacing", () => {
    expect(checkNickname("  Sharp  Shooter ")).toEqual({ ok: true, nickname: "Sharp Shooter", key: "sharpshooter" });
    expect(checkNickname("line_rider-22")).toMatchObject({ ok: true });
  });
  it("rejects bad lengths, characters, links and impersonation", () => {
    expect(checkNickname("ab").ok).toBe(false);
    expect(checkNickname("a".repeat(21)).ok).toBe(false);
    expect(checkNickname("<b>hi</b>").ok).toBe(false);
    expect(checkNickname("visit www.spam").ok).toBe(false);
    expect(checkNickname("LineMath").ok).toBe(false);
    expect(checkNickname("Admin").ok).toBe(false);
    expect(checkNickname(42).ok).toBe(false);
  });
  it("blocks slurs and profanity, including leetspeak", () => {
    expect(checkNickname("sh1t happens").ok).toBe(false);
    expect(checkNickname("F.U.C.K").ok).toBe(false);
  });
});

describe("winnerOf", () => {
  it("names the winner only once the score is final", async () => {
    const { winnerOf } = await import("../store");
    const base = { home: "Chiefs", away: "Bills", homeScore: 24, awayScore: 20, final: true };
    expect(winnerOf(base)).toBe("Chiefs");
    expect(winnerOf({ ...base, homeScore: 17 })).toBe("Bills");
    expect(winnerOf({ ...base, awayScore: 24 })).toBe("void");
    expect(winnerOf({ ...base, final: false })).toBeNull();
    expect(winnerOf(null)).toBeNull();
  });
});
