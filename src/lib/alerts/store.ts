import { randomUUID } from "crypto";
import webpush from "web-push";
import { Redis } from "@upstash/redis";
import { HUB_LEAGUES } from "@/lib/hub/leagues";
import { getHubBoard } from "@/lib/hub/store";
import { parseHubTime } from "@/lib/hub/slugs";
import { isPushConfigured, subscriptionKey, type PushSubscriptionJson } from "@/lib/news/push";
import { findSide, formatAmerican, isTriggered, sideName, type PriceAlert } from "./match";
import { bookLabel } from "@/lib/hub/leagues";
import { formatPrice } from "@/lib/hub/format";

const ALERTS_KEY = "alerts:v1";
const SUBS_KEY = "alerts:v1:subs";
const byEndpoint = (subKey: string) => `alerts:v1:ep:${subKey}`;

/** Per-browser and site-wide caps keep the store (and each check run) small. */
export const MAX_ALERTS_PER_BROWSER = 20;
export const MAX_ALERTS_TOTAL = 20_000;

interface StoredAlert extends PriceAlert {
  subKey: string;
}

let client: Redis | null = null;
function redis(): Redis {
  if (!client) {
    client = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL!, token: process.env.UPSTASH_REDIS_REST_TOKEN! });
  }
  return client;
}

let vapidReady = false;
function ensureVapid(): void {
  if (vapidReady) return;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT!, process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  vapidReady = true;
}

export type CreateResult = { ok: true; alert: PriceAlert } | { ok: false; status: number; error: string };

export async function createAlert(subscription: PushSubscriptionJson, alert: Omit<PriceAlert, "id" | "created">): Promise<CreateResult> {
  const r = redis();
  const subKey = subscriptionKey(subscription.endpoint);
  const [mine, total] = await Promise.all([r.scard(byEndpoint(subKey)), r.hlen(ALERTS_KEY)]);
  if (mine >= MAX_ALERTS_PER_BROWSER) return { ok: false, status: 409, error: `You can have up to ${MAX_ALERTS_PER_BROWSER} alerts at once.` };
  if (total >= MAX_ALERTS_TOTAL) return { ok: false, status: 503, error: "Alerts are full right now. Try again later." };

  const full: StoredAlert = { ...alert, id: randomUUID(), created: new Date().toISOString(), subKey };
  await Promise.all([
    r.hset(ALERTS_KEY, { [full.id]: JSON.stringify(full) }),
    r.hset(SUBS_KEY, { [subKey]: JSON.stringify(subscription) }),
    r.sadd(byEndpoint(subKey), full.id),
  ]);
  const { subKey: _omit, ...publicAlert } = full;
  void _omit;
  return { ok: true, alert: publicAlert };
}

/** Deletes an alert, but only for the browser that created it. */
export async function deleteAlert(id: string, endpoint: string): Promise<boolean> {
  const r = redis();
  const raw = await r.hget<string | StoredAlert>(ALERTS_KEY, id);
  if (!raw) return false;
  const alert: StoredAlert = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (alert.subKey !== subscriptionKey(endpoint)) return false;
  await removeStored(alert);
  return true;
}

async function removeStored(alert: StoredAlert): Promise<void> {
  const r = redis();
  await Promise.all([r.hdel(ALERTS_KEY, alert.id), r.srem(byEndpoint(alert.subKey), alert.id)]);
}

async function dropSubscription(subKey: string): Promise<void> {
  const r = redis();
  const ids = await r.smembers(byEndpoint(subKey));
  await Promise.all([...(ids.length ? [r.hdel(ALERTS_KEY, ...ids)] : []), r.del(byEndpoint(subKey)), r.hdel(SUBS_KEY, subKey)]);
}

export interface CheckSummary {
  checked: number;
  sent: number;
  expired: number;
}

/**
 * Sends a push for every alert whose side is now at the target price or better, then removes it.
 * Alerts for games that have started or left the board are removed silently.
 */
export async function checkPriceAlerts(now: Date = new Date()): Promise<CheckSummary> {
  const summary: CheckSummary = { checked: 0, sent: 0, expired: 0 };
  if (!isPushConfigured()) return summary;
  const r = redis();
  const all = await r.hgetall<Record<string, string | StoredAlert>>(ALERTS_KEY);
  if (!all) return summary;
  const alerts = Object.values(all).map((raw) => (typeof raw === "string" ? (JSON.parse(raw) as StoredAlert) : raw));
  if (alerts.length === 0) return summary;

  const leagues = [...new Set(alerts.map((a) => a.league))].filter((l) => HUB_LEAGUES.some((h) => h.slug === l));
  const boards = new Map(await Promise.all(leagues.map(async (l) => [l, await getHubBoard(l)] as const)));
  const subs = (await r.hgetall<Record<string, string | PushSubscriptionJson>>(SUBS_KEY)) ?? {};
  ensureVapid();

  for (const alert of alerts) {
    summary.checked++;
    const game = boards.get(alert.league)?.games.find((g) => String(g.id) === alert.gameId);
    if (!game || parseHubTime(game.start).getTime() <= now.getTime()) {
      await removeStored(alert);
      summary.expired++;
      continue;
    }
    const side = findSide(game, alert);
    if (!side || !isTriggered(side.best.decimal, alert.targetDecimal)) continue;

    const rawSub = subs[alert.subKey];
    if (!rawSub) {
      await removeStored(alert);
      continue;
    }
    const subscription: PushSubscriptionJson = typeof rawSub === "string" ? JSON.parse(rawSub) : rawSub;
    const payload = JSON.stringify({
      title: `Price alert: ${sideName(alert)} ${formatPrice(side.best.decimal, "american")}`,
      body: `${alert.matchup}: ${bookLabel(side.best.book)} now has ${formatPrice(side.best.decimal, "american")} (your target ${formatAmerican(alert.target)}). Confirm the price at the sportsbook before betting.`,
      url: alert.gamePath,
    });
    try {
      await webpush.sendNotification(subscription, payload);
      summary.sent++;
      await removeStored(alert);
    } catch (err) {
      const statusCode = (err as { statusCode?: number })?.statusCode;
      if (statusCode === 404 || statusCode === 410) await dropSubscription(alert.subKey);
      else console.error(`[alerts] push failed for ${alert.id}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return summary;
}
