import { createHash, createHmac } from "crypto";
import { safeEqual } from "./security";
import { SITE_URL } from "./seo";

/**
 * Who may call the scheduled endpoints: the GitHub Actions job, which sends our shared secret, or
 * Upstash QStash, which signs each request (HS256 JWT in the Upstash-Signature header).
 */

const CLOCK_SKEW_SECONDS = 30;

/** Checks a QStash signature for this exact URL and raw body against one signing key. */
export function verifyQStash(token: string, signingKey: string, url: string, body: string, nowSeconds: number): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [header, payload, signature] = parts;
  const expected = createHmac("sha256", signingKey).update(`${header}.${payload}`).digest("base64url");
  if (!safeEqual(signature.replace(/=+$/, ""), expected)) return false;
  try {
    const { alg } = JSON.parse(Buffer.from(header, "base64url").toString());
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
    return (
      alg === "HS256" &&
      claims.iss === "Upstash" &&
      claims.sub === url &&
      typeof claims.exp === "number" &&
      claims.exp > nowSeconds - CLOCK_SKEW_SECONDS &&
      typeof claims.nbf === "number" &&
      claims.nbf < nowSeconds + CLOCK_SKEW_SECONDS &&
      typeof claims.body === "string" &&
      claims.body.replace(/=+$/, "") === createHash("sha256").update(body).digest("base64url")
    );
  } catch {
    return false;
  }
}

export async function isScheduledCall(request: Request, now: Date = new Date()): Promise<boolean> {
  const secret = process.env.NEWS_INGEST_SECRET;
  if (secret && safeEqual(request.headers.get("x-news-ingest-secret"), secret)) return true;

  const token = request.headers.get("upstash-signature");
  // The second key is the one QStash moves to when keys are rotated.
  const keys = [process.env.QSTASH_CURRENT_SIGNING_KEY, process.env.QSTASH_NEXT_SIGNING_KEY].filter((k): k is string => Boolean(k));
  if (!token || token.length > 4096 || keys.length === 0) return false;
  const { pathname, search } = new URL(request.url);
  const body = await request.text();
  return keys.some((key) => verifyQStash(token, key, `${SITE_URL}${pathname}${search}`, body, now.getTime() / 1000));
}
