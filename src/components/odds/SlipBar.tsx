"use client";

import Link from "next/link";
import { useState } from "react";
import { clearSlip, parlayHref, removeLeg, toAmerican, useSlip } from "@/lib/slip";
import { bookLabel } from "@/lib/hub/leagues";

function fmt(a: number): string {
  return a > 0 ? `+${a}` : `${a}`;
}

/** Floating parlay slip: shows the combined price of the picks tapped on any odds board. */
export function SlipBar() {
  const legs = useSlip();
  const [open, setOpen] = useState(false);
  if (legs.length === 0) return null;

  const combined = legs.reduce((p, l) => p * l.decimal, 1);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-4 sm:pb-4" role="region" aria-label="Parlay slip">
      <div className="mx-auto max-w-xl rounded-2xl border border-line bg-surface-raised shadow-2xl">
        {open && (
          <ul className="max-h-[45vh] [&>*:nth-child(even)]:bg-ground overflow-y-auto px-4 pt-3">
            {legs.map((l) => (
              <li key={l.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0">
                  <Link href={l.gamePath} className="block truncate font-medium hover:underline">
                    {l.label}
                  </Link>
                  <span className="block truncate text-[13px] text-ink-dim">
                    {l.matchup} · {bookLabel(l.book)}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="tabular-nums font-semibold text-accent">{fmt(toAmerican(l.decimal))}</span>
                  <button
                    type="button"
                    onClick={() => removeLeg(l.key)}
                    aria-label={`Remove ${l.label}`}
                    className="min-h-8 px-1.5 text-ink-dim hover:text-ink"
                  >
                    ✕
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="text-left text-sm">
            <span className="font-semibold">
              {legs.length} pick{legs.length === 1 ? "" : "s"} ·{" "}
              <span className="tabular-nums text-accent">{fmt(toAmerican(legs.length > 1 ? combined : legs[0].decimal))}</span>
            </span>
            <span className="block text-[13px] text-ink-dim">
              {legs.length > 1 ? `$10 parlay pays $${(10 * combined).toFixed(2)}` : "Add another pick to build a parlay"} · {open ? "hide" : "show"} picks
            </span>
          </button>
          <span className="flex items-center gap-3">
            <button type="button" onClick={clearSlip} className="min-h-8 text-[13px] text-ink-dim hover:text-ink">
              Clear
            </button>
            {legs.length > 1 && (
              <Link href={parlayHref(legs)} className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-ink">
                Open in parlay calculator
              </Link>
            )}
          </span>
        </div>
        {open && legs.length > 1 && (
          <p className="px-4 pb-3 text-[13px] leading-snug text-ink-dim">
            Best prices may be at different books, and most books won&apos;t let you parlay picks from the same game. Prices are a snapshot: confirm
            at the sportsbook.
          </p>
        )}
      </div>
    </div>
  );
}
