import { randomInt } from "crypto";
import { Redis } from "@upstash/redis";
import { playerFromToken, type Player, type Result } from "./store";
import { isBlockedText } from "./rules";

/**
 * Private pick'em leagues: a named group with a short invite code. Members play the same weekly
 * pick'em as everyone else; a league page just ranks its members against each other, this week and
 * across every week since they joined LineMath.
 */

export const LEAGUE_MAX_MEMBERS = 100;
export const LEAGUES_PER_PLAYER = 10;
const NAME_MIN = 3;
const NAME_MAX = 40;
/** No 0/O or 1/I/L, so codes survive being read aloud. */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

let client: Redis | null = null;
function redis(): Redis {
  if (!client) client = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL!, token: process.env.UPSTASH_REDIS_REST_TOKEN! });
  return client;
}

const K = {
  league: (code: string) => `pk:lg:${code}`,
  members: (code: string) => `pk:lg:${code}:m`,
  playerLeagues: (id: string) => `pk:player:${id}:lg`,
  weekBoard: (week: string) => `pk:w:${week}:board`,
  total: "pk:total",
  player: (id: string) => `pk:player:${id}`,
};

export interface League {
  code: string;
  name: string;
  owner: string;
  created: string;
}

export interface LeagueStanding {
  rank: number;
  nickname: string;
  week: number;
  total: number;
  isOwner: boolean;
}

const fail = (status: number, error: string): { ok: false; status: number; error: string } => ({ ok: false, status, error });
const parse = <T,>(raw: unknown): T => (typeof raw === "string" ? (JSON.parse(raw) as T) : (raw as T));

export function newLeagueCode(): string {
  return Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

export function normalizeCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^[A-HJ-KM-NP-Z2-9]{6}$/.test(code) ? code : null;
}

/** League names follow the nickname rules (no links, slurs or impersonation), just longer. */
export function checkLeagueName(raw: unknown): { ok: true; name: string } | { ok: false; error: string } {
  if (typeof raw !== "string") return { ok: false, error: "Give your league a name." };
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < NAME_MIN || name.length > NAME_MAX) return { ok: false, error: `League names are ${NAME_MIN} to ${NAME_MAX} characters.` };
  if (!/^[\p{L}\p{N} '&.\-!?]+$/u.test(name)) return { ok: false, error: "Use letters, numbers, spaces and simple punctuation." };
  if (isBlockedText(name)) return { ok: false, error: "Pick a different league name." };
  return { ok: true, name };
}

export async function createLeague(token: unknown, nameRaw: unknown, now: Date = new Date()): Promise<Result<League>> {
  const player = await playerFromToken(token);
  if (!player) return fail(401, "Join the pick'em first.");
  if (player.banned) return fail(403, "This player can't create leagues.");
  const check = checkLeagueName(nameRaw);
  if (!check.ok) return fail(400, check.error);
  const r = redis();
  if ((await r.scard(K.playerLeagues(player.id))) >= LEAGUES_PER_PLAYER) return fail(409, `You can be in up to ${LEAGUES_PER_PLAYER} leagues.`);
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newLeagueCode();
    const league: League = { code, name: check.name, owner: player.id, created: now.toISOString() };
    if ((await r.set(K.league(code), JSON.stringify(league), { nx: true })) !== "OK") continue;
    await Promise.all([r.sadd(K.members(code), player.id), r.sadd(K.playerLeagues(player.id), code)]);
    return { ok: true, value: league };
  }
  return fail(503, "Couldn't create a league right now. Try again.");
}

export async function getLeague(codeRaw: unknown): Promise<League | null> {
  const code = normalizeCode(codeRaw);
  if (!code) return null;
  const raw = await redis().get(K.league(code));
  return raw ? parse<League>(raw) : null;
}

export async function joinLeague(token: unknown, codeRaw: unknown): Promise<Result<League>> {
  const player = await playerFromToken(token);
  if (!player) return fail(401, "Join the pick'em first.");
  if (player.banned) return fail(403, "This player can't join leagues.");
  const league = await getLeague(codeRaw);
  if (!league) return fail(404, "No league with that code.");
  const r = redis();
  if (await r.sismember(K.members(league.code), player.id)) return { ok: true, value: league };
  if ((await r.scard(K.members(league.code))) >= LEAGUE_MAX_MEMBERS) return fail(409, "That league is full.");
  if ((await r.scard(K.playerLeagues(player.id))) >= LEAGUES_PER_PLAYER) return fail(409, `You can be in up to ${LEAGUES_PER_PLAYER} leagues.`);
  await Promise.all([r.sadd(K.members(league.code), player.id), r.sadd(K.playerLeagues(player.id), league.code)]);
  return { ok: true, value: league };
}

export async function leaveLeague(token: unknown, codeRaw: unknown): Promise<Result<true>> {
  const player = await playerFromToken(token);
  if (!player) return fail(401, "Join the pick'em first.");
  const code = normalizeCode(codeRaw);
  if (!code) return fail(400, "Unknown league.");
  const r = redis();
  await Promise.all([r.srem(K.members(code), player.id), r.srem(K.playerLeagues(player.id), code)]);
  return { ok: true, value: true };
}

export async function myLeagues(player: Player): Promise<League[]> {
  const r = redis();
  const codes = ((await r.smembers(K.playerLeagues(player.id))) ?? []) as string[];
  const raws = await Promise.all(codes.map((c) => r.get(K.league(c))));
  return raws.filter(Boolean).map((raw) => parse<League>(raw)).sort((a, b) => a.name.localeCompare(b.name));
}

/** Members ranked by this week's points, then by total points. Banned players are left out. */
export async function leagueStandings(league: League, week: string): Promise<LeagueStanding[]> {
  const r = redis();
  const ids = ((await r.smembers(K.members(league.code))) ?? []) as string[];
  if (ids.length === 0) return [];
  const [players, weekPts, totalPts] = await Promise.all([
    Promise.all(ids.map((id) => r.get(K.player(id)))),
    Promise.all(ids.map((id) => r.zscore(K.weekBoard(week), id))),
    Promise.all(ids.map((id) => r.zscore(K.total, id))),
  ]);
  const rows = ids
    .map((id, i) => {
      const p = players[i] ? parse<Player>(players[i]) : null;
      if (!p || p.banned) return null;
      return { nickname: p.nickname, week: Number(weekPts[i] ?? 0), total: Number(totalPts[i] ?? 0), isOwner: id === league.owner, rank: 0 };
    })
    .filter((x): x is LeagueStanding => x !== null)
    .sort((a, b) => b.week - a.week || b.total - a.total || a.nickname.localeCompare(b.nickname));
  rows.forEach((row, i) => (row.rank = i > 0 && row.week === rows[i - 1].week && row.total === rows[i - 1].total ? rows[i - 1].rank : i + 1));
  return rows;
}
