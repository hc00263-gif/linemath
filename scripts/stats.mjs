// Prints how many visits really used each tool: `pnpm stats`. Reads STATS_KEY from .env.local.
import { readFileSync } from "node:fs";
const key = /^STATS_KEY=(.+)$/m.exec(readFileSync(new URL("../.env.local", import.meta.url), "utf8"))?.[1]?.trim();
if (!key) throw new Error("STATS_KEY is missing from .env.local");
const res = await fetch("https://www.linemath.com/api/usage", { headers: { "x-stats-key": key } });
if (!res.ok) throw new Error(`Stats request failed: ${res.status}`);
const { days } = await res.json();
for (const span of [7, 30]) {
  const total = {};
  for (const { counts } of days.slice(0, span)) for (const [k, v] of Object.entries(counts)) total[k] = (total[k] ?? 0) + Number(v);
  const { engaged = 0, returning = 0, ...tools } = total;
  console.log(`\nLast ${span} days: ${engaged} real visits, ${returning} returning (${engaged ? Math.round((returning / engaged) * 100) : 0}%)`);
  console.table(Object.fromEntries(Object.entries(tools).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, { visits: v }])));
}
