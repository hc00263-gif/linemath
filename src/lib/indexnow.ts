import { Redis } from "@upstash/redis";
import { SITE_URL } from "./seo";
import { DAILY_PAGES } from "./sitePages";

/** Public by design: IndexNow proves site ownership by finding this key at /<key>.txt. */
export const INDEXNOW_KEY = "745c3e791f5b814aee7ed6084e0b808b";

/** Tells Bing, Yandex and other IndexNow engines (and through Bing, DuckDuckGo and Yahoo) that pages changed. */
export async function submitToIndexNow(paths: string[]): Promise<number> {
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE_URL).host,
      key: INDEXNOW_KEY,
      keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
      urlList: paths.map((p) => `${SITE_URL}${p}`),
    }),
    signal: AbortSignal.timeout(8000),
  });
  return res.status;
}

/** Once a day, from the ingest job: the pages whose odds change daily. */
export async function submitDailyPages(now: Date = new Date()): Promise<{ status: number } | { skipped: true }> {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) return { skipped: true };
  const redis = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN });
  const claimed = await redis.set(`indexnow:${now.toISOString().slice(0, 10)}`, 1, { nx: true, ex: 172_800 });
  return claimed === "OK" ? { status: await submitToIndexNow(DAILY_PAGES) } : { skipped: true };
}
