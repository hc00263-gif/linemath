"use client";

import { useState } from "react";
import type { OddsFormat } from "@/lib/odds/convert";
import { OddsFormatToggle } from "@/components/ui/OddsFormatToggle";
import { bookLabel } from "@/lib/hub/leagues";
import { formatLine, formatPrice } from "@/lib/hub/format";
import type { HubSide, MarketKey } from "@/lib/hub/types";
import type { FairLine } from "@/lib/hub/games";

export interface GameMarket {
  key: MarketKey;
  label: string;
  sides: HubSide[];
  fair: FairLine | null;
}

function sideLabel(side: HubSide, market: MarketKey): string {
  if (market === "h2h") return side.selection;
  return `${side.selection} ${formatLine(side.point, market === "spreads")}`;
}

/** Every main market for one game: best price per side, the no-vig fair price, the edge, and every book. */
export function GameOdds({ markets }: { markets: GameMarket[] }) {
  const [format, setFormat] = useState<OddsFormat>("american");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end">
        <OddsFormatToggle value={format} onChange={setFormat} />
      </div>
      {markets.map((m) => (
        <section key={m.key} aria-labelledby={`market-${m.key}`} className="rounded-xl border border-line bg-surface p-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id={`market-${m.key}`} className="text-base font-semibold tracking-tight">
              {m.label}
            </h2>
            {m.fair && (
              <span className="font-mono text-xs text-ink-dim">
                fair price: {m.fair.source === "pinnacle" ? "Pinnacle no-vig" : "market consensus, no-vig"}
              </span>
            )}
          </div>
          {m.sides.length === 0 ? (
            <p className="text-sm text-ink-dim">No lines posted for this market yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {m.sides.map((side, i) => {
                const p = m.fair?.probabilities[i];
                const edge = p != null ? (side.best.decimal * p - 1) * 100 : null;
                const books = Object.entries(side.books).sort((a, b) => b[1] - a[1]);
                return (
                  <li key={`${side.selection}-${side.point}`} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-sm font-medium">{sideLabel(side, m.key)}</span>
                      <span className="flex items-center gap-2.5">
                        <span className="text-xs text-ink-dim">{bookLabel(side.best.book)}</span>
                        <span className="min-w-16 rounded-md bg-fill px-2 py-1 text-center font-mono text-sm font-semibold text-accent">
                          {formatPrice(side.best.decimal, format)}
                        </span>
                      </span>
                    </div>
                    {p != null && (
                      <p className="mt-1 font-mono text-xs text-ink-dim">
                        fair {formatPrice(1 / p, format)} · {(p * 100).toFixed(1)}% win
                        {edge != null && (
                          <>
                            {" · best price "}
                            <span className={edge > 0 ? "text-positive" : undefined}>
                              {edge > 0 ? "+" : ""}
                              {edge.toFixed(1)}% vs fair
                            </span>
                          </>
                        )}
                      </p>
                    )}
                    {books.length > 1 && (
                      <details className="mt-1.5 text-xs text-ink-dim">
                        <summary className="cursor-pointer py-1 select-none hover:text-ink">Compare {books.length} books</summary>
                        <ul className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
                          {books.map(([book, price]) => (
                            <li key={book} className="flex justify-between gap-2 font-mono">
                              <span className="font-sans">{bookLabel(book)}</span>
                              <span className={book === side.best.book ? "font-semibold text-accent" : undefined}>{formatPrice(price, format)}</span>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
