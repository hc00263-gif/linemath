"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { STATS, type PropLeague } from "@/lib/props/stats";
import { bestSide, type SheetRow, type Split } from "@/lib/props/sheet";
import { formatAmerican } from "@/lib/odds/format";

const FIRST = 50;
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Every posted line for the day, best gap first, with a stat filter and a name search. No row is held back. */
export function SheetTable({ league, rows }: { league: PropLeague; rows: SheetRow[] }) {
  const [stat, setStat] = useState("all");
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const labels = useMemo(() => new Map(STATS[league].map((s) => [s.key, s.label])), [league]);
  const present = STATS[league].filter((s) => rows.some((r) => r.stat === s.key));
  const q = query.trim().toLowerCase();
  const shown = rows.filter((r) => (stat === "all" || r.stat === stat) && (!q || r.name.toLowerCase().includes(q) || r.matchup.toLowerCase().includes(q)));
  const visible = all ? shown : shown.slice(0, FIRST);
  const window = (s: Split, side: "over" | "under") => `${side === "over" ? s[0] : s[1]}/${s[0] + s[1]}`;
  const field = "h-11 rounded-lg border border-line bg-surface px-3 text-[16px] outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

  return (
    <div data-ui className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <select aria-label="Stat" value={stat} onChange={(e) => setStat(e.target.value)} className={field}>
          <option value="all">All stats</option>
          {present.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <input type="search" aria-label="Player or team" placeholder="Player or team" value={query} onChange={(e) => setQuery(e.target.value)} className={`${field} sm:max-w-xs sm:flex-1`} />
      </div>
      <div className="overflow-x-auto bg-surface">
        <table className="w-full text-left sm:min-w-[720px] text-[15px] tabular-nums">
          <thead className="text-[14px] text-ink-dim">
            <tr>
              <th className="px-2 py-3 sm:px-4 font-medium">Player</th>
              <th className="px-2 py-3 sm:px-4 font-medium max-sm:hidden">Bet</th>
              <th className="px-2 py-3 sm:px-4 text-right font-medium">Price</th>
              <th className="px-2 py-3 sm:px-4 text-right font-medium max-sm:hidden">Last 5</th>
              <th className="px-2 py-3 sm:px-4 text-right font-medium">Last 10</th>
              <th className="px-2 py-3 sm:px-4 text-right font-medium">Season</th>
              <th className="px-2 py-3 sm:px-4 text-right font-medium max-sm:hidden">Needs</th>
              <th className="px-2 py-3 sm:px-4 text-right font-medium">Gap</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => {
              const b = bestSide(r);
              const params = new URLSearchParams({ league, player: r.id, stat: r.stat, line: String(r.line), side: b.side, ...(b.price ? { odds: formatAmerican(b.price) } : {}) });
              const bet = `${b.side === "over" ? "Over" : "Under"} ${r.line} ${(labels.get(r.stat) ?? r.stat).toLowerCase()}`;
              return (
                <tr key={`${r.id}:${r.event}:${r.stat}`} className="even:bg-ground">
                  <td className="px-2 py-2.5 sm:px-4">
                    <Link href={`/prop-checker?${params}`} prefetch={false} className="text-[16px] font-semibold hover:text-accent hover:underline">
                      {r.name}
                    </Link>
                    <span className="ml-2 text-ink-dim">{r.team}</span>
                    <span className="block sm:hidden">{bet}</span>
                  </td>
                  <td className="px-2 py-2.5 max-sm:hidden sm:px-4">{bet}</td>
                  <td className="px-2 py-2.5 sm:px-4 text-right font-semibold">{b.price ? formatAmerican(b.price) : "n/a"}</td>
                  <td className="px-2 py-2.5 sm:px-4 text-right max-sm:hidden">{window(r.l5, b.side)}</td>
                  <td className="px-2 py-2.5 sm:px-4 text-right">{window(r.l10, b.side)}</td>
                  <td className="px-2 py-2.5 sm:px-4 text-right">
                    {pct(b.rate)} <span className="text-ink-dim max-sm:hidden">({window(r.season, b.side)})</span>
                  </td>
                  <td className="px-2 py-2.5 sm:px-4 text-right max-sm:hidden">{b.need === null ? "n/a" : pct(b.need)}</td>
                  <td className="px-2 py-2.5 sm:px-4 text-right font-semibold">{b.gap === null ? "n/a" : `${b.gap >= 0 ? "+" : "−"}${Math.abs(b.gap * 100).toFixed(0)}`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 && <p className="px-4 py-6 text-[16px]">Nothing matches. Try another stat or name.</p>}
      </div>
      {!all && shown.length > FIRST && (
        <button type="button" onClick={() => setAll(true)} className="press min-h-11 self-start rounded-full bg-ink px-5 text-[15px] font-semibold text-ground hover:bg-accent hover:text-accent-ink">
          Show all {shown.length} lines
        </button>
      )}
    </div>
  );
}
