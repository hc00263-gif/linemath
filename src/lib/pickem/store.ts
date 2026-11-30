import { createHash, randomBytes, randomUUID } from "crypto";
import { Redis } from "@upstash/redis";
import { HUB_LEAGUES } from "@/lib/hub/leagues";
import { getHubBoard, isHubConfigured } from "@/lib/hub/store";
import { findGame, gameSlug, mainLine, upcomingGames } from "@/lib/hub/games";
import { parseHubTime } from "@/lib/hub/slugs";
import type { HubGame } from "@/lib/hub/types";
import { checkNickname, pickPoints, previousWeekId, weekId } from "./rules";
import { createScoreSources } from "./results";

/**
 * Free nickname pick'em. Players pick moneyline winners; a correct pick scores the profit a $10 bet
 * would have made at the price when it was picked. No money, no prizes, no accounts: a player is a
 * random token kept in their browser plus a public nickname.
 *
 * Final scores come from `results:v1:<league>` (a hash of game slug -> {home, away, homeScore, awayScore,
 * final}) first, then the free public feeds in ./results.ts in order. A score found in a feed is saved to
 * that key, so each game is looked up once.
 */

export const MAX_PICKS_PER_WEEK = 100;
/** Leagues in the contest: two-way moneylines only (soccer has a draw). */
export const PICKEM_LEAGUES = ["nfl", "nba", "nhl", "ncaaf", "ufc"];
/** Hours after kickoff before we start looking for a final score. */
const GRADE_AFTER_HOURS = 2.5;

let client: Redis | null = null;
function redis(): Redis {
  if (!client) client = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL!, token: process.env.UPSTASH_REDIS_REST_TOKEN! });
  return client;
}

export function isPickemConfigured(): boolean {
  return isHubConfigured();
}

const K = {
  player: (id: string) => `pk:player:${id}`,
  nick: (key: string) => `pk:nick:${key}`,
  token: (hash: string) => `pk:token:${hash}`,
  picks: (week: string, player: string) => `pk:w:${week}:p:${player}`,
  record: (week: string, player: string) => `pk:w:${week}:rec:${player}`,
  board: (week: string) => `pk:w:${week}:board`,
  games: (week: string) => `pk:w:${week}:games`,
  gamePicks: (gameKey: string) => `pk:g:${gameKey}`,
  graded: "pk:graded",
  /** Every graded point a player has ever scored, for league standings. */
  total: "pk:total",
  results: (league: string) => `results:v1:${league}`,
};

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const parse = <T,>(raw: unknown): T => (typeof raw === "string" ? (JSON.parse(raw) as T) : (raw as T));

export interface Player {
  id: string;
  nickname: string;
  banned?: boolean;
}

export interface Pick {
  gameKey: string;
  league: string;
  slug: string;
  home: string;
  away: string;
  start: string;
  team: string;
  decimal: number;
  /** Set once graded: "win", "loss" or "void". */
  result?: "win" | "loss" | "void";
}

export interface SlateGame {
  gameKey: string;
  league: string;
  slug: string;
  home: string;
  away: string;
  start: string;
  prices: Record<string, number>;
}

export type Result<T> = { ok: true; value: T } | { ok: false; status: number; error: string };
const fail = (status: number, error: string): { ok: false; status: number; error: string } => ({ ok: false, status, error });

export async function join(nicknameRaw: unknown): Promise<Result<{ token: string; player: Player }>> {
  const check = checkNickname(nicknameRaw);
  if (!check.ok) return fail(400, check.error);
  const r = redis();
  const id = randomUUID();
  const claimed = await r.set(K.nick(check.key), id, { nx: true });
  if (claimed !== "OK") return fail(409, "That nickname is taken. Try another.");
  const token = randomBytes(32).toString("hex");
  const player: Player = { id, nickname: check.nickname };
  await Promise.all([r.set(K.player(id), JSON.stringify(player)), r.set(K.token(hashToken(token)), id)]);
  return { ok: true, value: { token, player } };
}

export async function playerFromToken(token: unknown): Promise<Player | null> {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
  const r = redis();
  const id = await r.get<string>(K.token(hashToken(token)));
  if (!id) return null;
  const raw = await r.get(K.player(id));
  return raw ? parse<Player>(raw) : null;
}

function moneyline(game: HubGame): Record<string, number> | null {
  const sides = mainLine(game, "h2h");
  if (sides.length !== 2 || sides.some((s) => s.selection !== game.home && s.selection !== game.away)) return null;
  return Object.fromEntries(sides.map((s) => [s.selection, s.best.decimal]));
}

/** This week's open games: not started, two-way moneyline posted. */
export async function slate(now: Date = new Date()): Promise<SlateGame[]> {
  const week = weekId(now);
  const boards = await Promise.all(PICKEM_LEAGUES.map((l) => getHubBoard(l)));
  const out: SlateGame[] = [];
  for (const board of boards) {
    if (!board) continue;
    for (const g of upcomingGames(board, now)) {
      if (weekId(parseHubTime(g.start)) !== week) continue;
      const prices = moneyline(g);
      if (!prices) continue;
      const slug = gameSlug(g);
      out.push({ gameKey: `${board.league}:${slug}`, league: board.league, slug, home: g.home, away: g.away, start: g.start, prices });
    }
  }
  return out.sort((a, b) => parseHubTime(a.start).getTime() - parseHubTime(b.start).getTime());
}

export async function makePick(token: unknown, body: Record<string, unknown>, now: Date = new Date()): Promise<Result<Pick>> {
  const player = await playerFromToken(token);
  if (!player) return fail(401, "Join the contest first.");
  if (player.banned) return fail(403, "This player can't make picks.");
  const league = typeof body.league === "string" && PICKEM_LEAGUES.includes(body.league) ? body.league : null;
  if (!league || typeof body.game !== "string" || typeof body.team !== "string") return fail(400, "Unknown game.");
  const board = await getHubBoard(league);
  const game = board ? findGame(board, body.game) : undefined;
  if (!game) return fail(404, "That game isn't on the board.");
  const start = parseHubTime(game.start);
  if (start.getTime() <= now.getTime()) return fail(409, "That game has started. Picks are locked.");
  const week = weekId(now);
  if (weekId(start) !== week) return fail(409, "That game is in a later contest week.");
  const prices = moneyline(game);
  const team = body.team;
  if (!prices || !(team in prices)) return fail(400, "Pick one of the two teams.");

  const r = redis();
  const slug = gameSlug(game);
  const gameKey = `${league}:${slug}`;
  const existing = await r.hget(K.picks(week, player.id), gameKey);
  if (!existing && (await r.hlen(K.picks(week, player.id))) >= MAX_PICKS_PER_WEEK) return fail(409, `Up to ${MAX_PICKS_PER_WEEK} picks a week.`);

  const pick: Pick = { gameKey, league, slug, home: game.home, away: game.away, start: game.start, team, decimal: prices[team] };
  await Promise.all([
    r.hset(K.picks(week, player.id), { [gameKey]: JSON.stringify(pick) }),
    r.hset(K.gamePicks(gameKey), { [player.id]: JSON.stringify({ week, team, decimal: pick.decimal }) }),
    r.hset(K.games(week), { [gameKey]: JSON.stringify({ league, slug, home: game.home, away: game.away, start: game.start }) }),
    r.zincrby(K.board(week), 0, player.id),
  ]);
  return { ok: true, value: pick };
}

export async function removePick(token: unknown, gameKey: unknown, now: Date = new Date()): Promise<Result<true>> {
  const player = await playerFromToken(token);
  if (!player) return fail(401, "Join the contest first.");
  if (typeof gameKey !== "string" || gameKey.length > 200) return fail(400, "Unknown pick.");
  const week = weekId(now);
  const r = redis();
  const raw = await r.hget(K.picks(week, player.id), gameKey);
  if (!raw) return { ok: true, value: true };
  const pick = parse<Pick>(raw);
  if (parseHubTime(pick.start).getTime() <= now.getTime()) return fail(409, "That game has started. Picks are locked.");
  await Promise.all([r.hdel(K.picks(week, player.id), gameKey), r.hdel(K.gamePicks(gameKey), player.id)]);
  return { ok: true, value: true };
}

export async function myPicks(token: unknown, week: string): Promise<{ player: Player; picks: Pick[]; points: number } | null> {
  const player = await playerFromToken(token);
  if (!player) return null;
  const r = redis();
  const [raw, score] = await Promise.all([r.hgetall<Record<string, unknown>>(K.picks(week, player.id)), r.zscore(K.board(week), player.id)]);
  const picks = Object.values(raw ?? {}).map((p) => parse<Pick>(p));
  return { player, picks: picks.sort((a, b) => parseHubTime(a.start).getTime() - parseHubTime(b.start).getTime()), points: Number(score ?? 0) };
}

export interface LeaderRow {
  rank: number;
  nickname: string;
  points: number;
  wins: number;
  losses: number;
}

export async function leaderboard(week: string, limit = 50): Promise<LeaderRow[]> {
  if (!isPickemConfigured()) return [];
  const r = redis();
  const rows = ((await r.zrange(K.board(week), 0, limit - 1, { rev: true, withScores: true })) ?? []) as (string | number)[];
  const entries: { id: string; points: number }[] = [];
  for (let i = 0; i < rows.length; i += 2) entries.push({ id: String(rows[i]), points: Number(rows[i + 1]) });
  if (entries.length === 0) return [];
  const [players, records] = await Promise.all([
    Promise.all(entries.map((e) => r.get(K.player(e.id)))),
    Promise.all(entries.map((e) => r.hgetall<Record<string, string | number>>(K.record(week, e.id)))),
  ]);
  const out: LeaderRow[] = [];
  entries.forEach((e, i) => {
    const p = players[i] ? parse<Player>(players[i]) : null;
    if (!p || p.banned) return;
    out.push({ rank: 0, nickname: p.nickname, points: e.points, wins: Number(records[i]?.w ?? 0), losses: Number(records[i]?.l ?? 0) });
  });
  out.forEach((row, i) => (row.rank = i > 0 && row.points === out[i - 1].points ? out[i - 1].rank : i + 1));
  return out;
}

interface FinalScore {
  home: string;
  away: string;
  homeScore: number;
  awayScore: number;
  final: boolean;
}

/** Winner from a final score: the team name, "void" for a tie, or null while not final. */
export function winnerOf(score: FinalScore | null | undefined): string | "void" | null {
  if (!score || !score.final || !Number.isFinite(score.homeScore) || !Number.isFinite(score.awayScore)) return null;
  if (score.homeScore === score.awayScore) return "void";
  return score.homeScore > score.awayScore ? score.home : score.away;
}

/**
 * Grades every picked game in this week and last week that should be over and has a final score.
 * Safe to run repeatedly: each game is graded once.
 */
export async function gradePickem(now: Date = new Date()): Promise<{ graded: number; pending: number; sources: Record<string, number> }> {
  const summary = { graded: 0, pending: 0, sources: {} as Record<string, number> };
  const findFinal = createScoreSources();
  if (!isPickemConfigured()) return summary;
  const r = redis();
  const thisWeek = weekId(now);
  for (const week of [thisWeek, previousWeekId(thisWeek)]) {
    const games = await r.hgetall<Record<string, unknown>>(K.games(week));
    if (!games) continue;
    for (const [gameKey, raw] of Object.entries(games)) {
      const g = parse<{ league: string; slug: string; home: string; away: string; start: string }>(raw);
      if (parseHubTime(g.start).getTime() + GRADE_AFTER_HOURS * 3_600_000 > now.getTime()) continue;
      if (await r.sismember(K.graded, gameKey)) continue;
      const scoreRaw = await r.hget(K.results(g.league), g.slug);
      let score = scoreRaw ? parse<FinalScore>(scoreRaw) : null;
      let source = "results";
      if (!score?.final) {
        const found = await findFinal({ league: g.league, home: g.home, away: g.away, start: g.start });
        if (found) {
          score = found.score;
          source = found.source;
          await r.hset(K.results(g.league), { [g.slug]: JSON.stringify(found.score) });
        }
      }
      const winner = winnerOf(score);
      if (!winner) {
        summary.pending++;
        continue;
      }
      const picks = (await r.hgetall<Record<string, unknown>>(K.gamePicks(gameKey))) ?? {};
      for (const [playerId, pr] of Object.entries(picks)) {
        const p = parse<{ week: string; team: string; decimal: number }>(pr);
        const result: Pick["result"] = winner === "void" ? "void" : p.team === winner ? "win" : "loss";
        const stored = await r.hget(K.picks(p.week, playerId), gameKey);
        if (stored) await r.hset(K.picks(p.week, playerId), { [gameKey]: JSON.stringify({ ...parse<Pick>(stored), result }) });
        if (result === "win") {
          await r.zincrby(K.board(p.week), pickPoints(p.decimal), playerId);
          await r.zincrby(K.total, pickPoints(p.decimal), playerId);
          await r.hincrby(K.record(p.week, playerId), "w", 1);
        } else if (result === "loss") {
          await r.hincrby(K.record(p.week, playerId), "l", 1);
        }
      }
      await r.sadd(K.graded, gameKey);
      summary.graded++;
      summary.sources[source] = (summary.sources[source] ?? 0) + 1;
    }
  }
  return summary;
}

/** Admin: hide a player from leaderboards, block their picks and free the nickname. */
export async function banByNickname(nickname: string): Promise<boolean> {
  const check = checkNickname(nickname);
  const key = check.ok ? check.key : nickname.toLowerCase().replace(/[ _.-]+/g, "");
  const r = redis();
  const id = await r.get<string>(K.nick(key));
  if (!id) return false;
  const raw = await r.get(K.player(id));
  if (!raw) return false;
  await Promise.all([r.set(K.player(id), JSON.stringify({ ...parse<Player>(raw), banned: true })), r.del(K.nick(key))]);
  return true;
}

/** Admin / results feed: record a final score so the game can be graded. */
export async function recordResult(league: string, score: FinalScore & { slug: string }): Promise<void> {
  if (!HUB_LEAGUES.some((l) => l.slug === league)) throw new Error("Unknown league");
  const { slug, ...rest } = score;
  await redis().hset(K.results(league), { [slug]: JSON.stringify(rest) });
}
