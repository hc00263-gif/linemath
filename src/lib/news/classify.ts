import { NewsItem } from "./types";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
/**
 * Free OpenRouter models only, tried in order: OpenRouter moves to the next when one is down, rate-limited
 * or withdrawn. The free roster changes often, so the last entry is OpenRouter's own router, which picks
 * any free model. Current list: https://openrouter.ai/models?max_price=0
 */
const MODELS = ["google/gemma-4-31b-it:free", "nvidia/nemotron-3-ultra-550b-a55b:free", "openrouter/free"];
/** One batch per run. Anything left over, or that fails, is picked up again by the next run. */
export const BATCH_SIZE = 25;
/** A story that still isn't sorted after a day is old news, so stop trying. */
const RETRY_WINDOW_MS = 24 * 60 * 60 * 1000;
/** Late sorting still counts for the feed, but nobody wants a "breaking" alert hours afterwards. */
const ALERT_WINDOW_MS = 3 * 60 * 60 * 1000;
/** One timeout per attempt; each attempt leads with a different model. Together they must fit well inside
 * the route's 60 s limit, and two requests a run keeps us near the free daily allowance. */
const ATTEMPT_TIMEOUTS_MS = [20_000, 15_000];

interface Classification {
  id: string;
  isMajor: boolean;
  summary: string;
}

export function isClassifierConfigured(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

/** Unsorted stories worth sorting now: new ones plus recent ones an earlier run failed on, newest first. */
export function pickUnsorted(fresh: NewsItem[], stored: NewsItem[], now = Date.now()): NewsItem[] {
  const byId = new Map<string, NewsItem>();
  for (const item of [...stored, ...fresh]) byId.set(item.id, item);
  return [...byId.values()]
    .filter((item) => item.isMajor === undefined && now - Date.parse(item.ingestedAt) < RETRY_WINDOW_MS)
    .sort((a, b) => Date.parse(b.ingestedAt) - Date.parse(a.ingestedAt))
    .slice(0, BATCH_SIZE);
}

/** Stories recent enough to send an alert for, even if they were sorted on a retry. */
export function alertable(items: NewsItem[], now = Date.now()): NewsItem[] {
  return items.filter((item) => now - Date.parse(item.ingestedAt) < ALERT_WINDOW_MS);
}

function buildPrompt(items: NewsItem[]): string {
  const list = items.map((item, i) => `- id: ${i + 1}\n  sport: ${item.sport}\n  headline: ${item.title}`).join("\n");
  return (
    "You are a sports news editor. For each headline below, decide if it is MAJOR " +
    "(a real breaking story: injury to a starter/star, trade, signing, suspension, " +
    "fight/game result, coaching change, major transfer, major upset) versus ROUTINE " +
    "(previews, opinion columns, minor roster moves, recaps of games already widely known, filler).\n\n" +
    "Respond with ONLY a JSON array, one object per headline, in this exact shape:\n" +
    '[{"id": "<number>", "isMajor": true|false, "summary": "<one short plain sentence, or empty string if not major>"}]\n\n' +
    `Headlines:\n${list}`
  );
}

export function parseClassifications(raw: string): Classification[] {
  // Models occasionally wrap JSON in prose or code fences despite instructions — pull out the array.
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[0]);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && ["string", "number"].includes(typeof e.id) && typeof e.isMajor === "boolean")
      .map((e) => ({ id: String(e.id), isMajor: e.isMajor, summary: typeof e.summary === "string" ? e.summary : "" }));
  } catch {
    return [];
  }
}

async function askModel(items: NewsItem[], models: string[], timeoutMs: number): Promise<NewsItem[]> {
  const res = await fetch(OPENROUTER_URL, {
    method: "POST",
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://www.linemath.com",
      "X-Title": "LineMath News Classifier",
    },
    body: JSON.stringify({
      models,
      messages: [{ role: "user", content: buildPrompt(items) }],
      temperature: 0,
      // Thinking out loud is what made these models run past the timeout.
      reasoning: { enabled: false },
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const byId = new Map(parseClassifications(data?.choices?.[0]?.message?.content ?? "").map((c) => [c.id, c]));
  const sorted = items.flatMap((item, i) => {
    const result = byId.get(String(i + 1));
    return result ? [{ ...item, isMajor: result.isMajor, summary: result.summary || null }] : [];
  });
  if (sorted.length === 0) throw new Error(`no usable answer from ${data?.model ?? "model"}`);
  console.log(`[news] sorted ${sorted.length} of ${items.length} with ${data?.model}`);
  return sorted;
}

/**
 * Sorts stories into major/routine with a short summary, and returns only the ones that got an answer.
 * The rest stay unsorted in the feed, where `pickUnsorted` finds them on the next run. Never throws.
 */
export async function classifyItems(items: NewsItem[]): Promise<NewsItem[]> {
  if (items.length === 0 || !isClassifierConfigured()) return [];
  for (const [attempt, timeoutMs] of ATTEMPT_TIMEOUTS_MS.entries()) {
    try {
      return await askModel(items, MODELS.slice(attempt), timeoutMs);
    } catch (err) {
      console.error(`[news] sorting attempt ${attempt + 1} failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return [];
}
