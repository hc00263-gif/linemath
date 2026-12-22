import { Redis } from "@upstash/redis";

const KEEP_SECONDS = 120 * 86_400;
const ET_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });
const key = (d: Date) => `use:v1:${ET_DAY.format(d)}`;

let client: Redis | null = null;
function redis(): Redis | null {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) return null;
  if (!client) client = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN });
  return client;
}

/** Adds one to today's count for an event. */
export async function countUse(event: string, now: Date = new Date()): Promise<void> {
  const r = redis();
  if (!r) return;
  await r.hincrby(key(now), event, 1);
  await r.expire(key(now), KEEP_SECONDS);
}

/** Counts per US Eastern day, newest first. */
export async function readUse(days: number, now: Date = new Date()): Promise<{ day: string; counts: Record<string, number> }[]> {
  const r = redis();
  if (!r) return [];
  const dates = Array.from({ length: days }, (_, i) => new Date(now.getTime() - i * 86_400_000));
  const rows = await Promise.all(dates.map((d) => r.hgetall<Record<string, number>>(key(d))));
  return dates.map((d, i) => ({ day: ET_DAY.format(d), counts: rows[i] ?? {} }));
}
