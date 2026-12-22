import { CALCULATORS } from "@/lib/calculators";

/** Everything we count. Fixed names only, so nothing a visitor types can end up in the counts. */
const EXTRA = ["prop-checker", "props", "daily", "quiz", "pickem", "best-odds", "futures"];
export const TOOL_EVENTS = new Set([...CALCULATORS.map((c) => c.slug), ...EXTRA]);

export function isUsageEvent(name: unknown): name is string {
  return typeof name === "string" && (name === "engaged" || name === "returning" || TOOL_EVENTS.has(name));
}

/** The tool a path belongs to, or null for guides, policies and the like. */
export function toolForPath(path: string): string | null {
  const first = path.split("/")[1] ?? "";
  return TOOL_EVENTS.has(first) ? first : null;
}

/** Crawlers, headless browsers and scripts that announce themselves. */
export function isBotAgent(ua: string | null): boolean {
  return !ua || /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|curl|wget|python|axios|node-fetch|phantom|puppeteer|playwright/i.test(ua);
}
