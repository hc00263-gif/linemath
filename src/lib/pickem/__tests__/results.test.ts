import { describe, expect, it } from "vitest";
import { etDate, matchGame, parseEspn, parseSportsDb, sameTeam } from "../results";

const game = { league: "nfl", home: "Kansas City Chiefs", away: "Buffalo Bills", start: "2026-11-30T01:20:00Z" };

describe("matching", () => {
  it("files late games under the US Eastern date", () => {
    expect(etDate("2026-11-30T01:20:00Z")).toBe("2026-11-29");
  });
  it("matches names loosely but not across different teams", () => {
    expect(sameTeam("St. Louis Blues", "St Louis Blues")).toBe(true);
    expect(sameTeam("Montréal Canadiens", "Montreal Canadiens")).toBe(true);
    expect(sameTeam("New York Jets", "New York Giants")).toBe(false);
    expect(sameTeam("Miami", "Miami (OH) RedHawks")).toBe(false);
    expect(sameTeam("LA Clippers", "Los Angeles Clippers")).toBe(true);
    expect(sameTeam("Utah Hockey Club", "Utah Mammoth")).toBe(true);
  });
  it("finds the game and handles a home/away swap", () => {
    expect(matchGame(game, [{ home: "Kansas City Chiefs", away: "Buffalo Bills", homeScore: 20, awayScore: 27, final: true }])).toMatchObject({ homeScore: 20, awayScore: 27 });
    expect(matchGame(game, [{ home: "Buffalo Bills", away: "Kansas City Chiefs", homeScore: 27, awayScore: 20, final: true }])).toMatchObject({ homeScore: 20, awayScore: 27 });
    expect(matchGame(game, [{ home: "Miami Dolphins", away: "New York Jets", homeScore: 1, awayScore: 0, final: true }])).toBeNull();
  });
});

describe("parseEspn", () => {
  it("reads team scores and completion", () => {
    const data = {
      events: [
        {
          competitions: [
            {
              status: { type: { completed: true } },
              competitors: [
                { homeAway: "home", score: "20", team: { displayName: "Kansas City Chiefs" } },
                { homeAway: "away", score: "27", team: { displayName: "Buffalo Bills" } },
              ],
            },
          ],
        },
        {
          competitions: [
            {
              status: { type: { completed: false } },
              competitors: [
                { homeAway: "home", score: "7", team: { displayName: "New York Jets" } },
                { homeAway: "away", score: "3", team: { displayName: "Miami Dolphins" } },
              ],
            },
          ],
        },
      ],
    };
    const games = parseEspn(data);
    expect(games[0]).toEqual({ home: "Kansas City Chiefs", away: "Buffalo Bills", homeScore: 20, awayScore: 27, final: true });
    expect(games[1].final).toBe(false);
  });
  it("reads fight winners from the winner flag", () => {
    const data = {
      events: [
        {
          competitions: [
            {
              status: { type: { completed: true } },
              competitors: [
                { winner: false, athlete: { displayName: "Fighter A" } },
                { winner: true, athlete: { displayName: "Fighter B" } },
              ],
            },
          ],
        },
      ],
    };
    expect(parseEspn(data)[0]).toMatchObject({ home: "Fighter A", away: "Fighter B", homeScore: 0, awayScore: 1, final: true });
  });
  it("survives junk", () => {
    expect(parseEspn(null)).toEqual([]);
    expect(parseEspn({ events: [{ competitions: [{ competitors: [] }] }] })).toEqual([]);
  });
});

describe("parseSportsDb", () => {
  it("only marks finished games final", () => {
    const games = parseSportsDb({
      events: [
        { strHomeTeam: "Kansas City Chiefs", strAwayTeam: "Buffalo Bills", intHomeScore: "20", intAwayScore: "27", strStatus: "FT" },
        { strHomeTeam: "New York Jets", strAwayTeam: "Miami Dolphins", intHomeScore: null, intAwayScore: null, strStatus: "NS" },
      ],
    });
    expect(games[0]).toMatchObject({ homeScore: 20, awayScore: 27, final: true });
    expect(games[1].final).toBe(false);
    expect(parseSportsDb({ events: null })).toEqual([]);
  });
});
