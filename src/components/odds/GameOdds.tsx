"use client";

import { useState } from "react";
import type { OddsFormat } from "@/lib/odds/convert";
import { OddsFormatToggle } from "@/components/ui/OddsFormatToggle";
import { bookLabel } from "@/lib/hub/leagues";
import { formatLine, formatPrice } from "@/lib/hub/format";
import type { HubSide, MarketKey } from "@/lib/hub/types";
import type { FairLine } from "@/lib/hub/games";
import { SlipPriceButton } from "./SlipPriceButton";
import { PriceAlertControl } from "./PriceAlertControl";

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
export interface GameRef {
  league: string;
  slug: string;
  path: string;
  matchup: string;
}

export function GameOdds({ markets, game }: { markets: GameMarket[]; game: GameRef }) {
  const [format, setFormat] = useState<OddsFormat>("american");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end">
        <OddsFormatToggle value={format} onChange={setFormat} />
      </div>
      {markets.map((m) => (
        <section key={m.key} aria-labelledby={`market-${m.key}`} className="rounded-lg bg-surface p-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h2 id={`market-${m.key}`} className="text-base font-semibold tracking-tight">
              {m.label}
            </h2>
            {m.fair && (
              <span className="tabular-nums text-[13px] text-ink-dim">
                fair price: {m.fair.source === "pinnacle" ? "Pinnacle no-vig" : "market consensus, no-vig"}
              </span>
            )}
          </div>
          {m.sides.length === 0 ? (
            <p className="text-sm text-ink-dim">No lines posted for this market yet.</p>
          ) : (
            <ul className="[&>*:nth-child(even)]:bg-ground">
              {m.sides.map((side, i) => {
                const p = m.fair?.probabilities[i];
                const edge = p != null ? (side.best.decimal * p - 1) * 100 : null;
                const books = Object.entries(side.books).sort((a, b) => b[1] - a[1]);
                return (
                  <li key={`${side.selection}-${side.point}`} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-sm font-medium">{sideLabel(side, m.key)}</span>
                      <span className="flex items-center gap-2.5">
                        <span className="text-[13px] text-ink-dim">{bookLabel(side.best.book)}</span>
                        <SlipPriceButton leg={{ key: `${game.path}#${m.key}`, label: m.key === "h2h" ? `${side.selection} moneyline` : sideLabel(side, m.key), matchup: game.matchup, gamePath: game.path, decimal: side.best.decimal, book: side.best.book }}>
                          {formatPrice(side.best.decimal, format)}
                        </SlipPriceButton>
                      </span>
                    </div>
                    {p != null && (
                      <p className="mt-1 tabular-nums text-[13px] text-ink-dim">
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
                    <PriceAlertControl
                      league={game.league}
                      game={game.slug}
                      gamePath={game.path}
                      matchup={game.matchup}
                      market={m.key}
                      selection={side.selection}
                      point={side.point ?? null}
                      label={sideLabel(side, m.key)}
                      bestDecimal={side.best.decimal}
                    />
                    {books.length > 1 && (
                      <details className="mt-1.5 text-[13px] text-ink-dim">
                        <summary className="cursor-pointer py-1 select-none hover:text-ink">Compare {books.length} books</summary>
                        <ul className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
                          {books.map(([book, price]) => (
                            <li key={book} className="flex justify-between gap-2 tabular-nums">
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
