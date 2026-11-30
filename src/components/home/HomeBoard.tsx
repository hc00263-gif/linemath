"use client";

import Link from "next/link";
import { useState } from "react";
import { bookLabel } from "@/lib/hub/leagues";
import { formatEt, formatPrice } from "@/lib/hub/format";
import type { TodayLeague } from "@/lib/hub/today";
import { gamePath } from "@/lib/hub/slugs";
import { SlipPriceButton } from "@/components/odds/SlipPriceButton";

/**
 * Today's board as an index and a sheet: league names on the left, and that league's games printed on
 * a sheet on the right with the best moneyline at any book. Tapping a price adds it to the parlay slip.
 */
export function HomeBoard({ leagues, updatedLabel }: { leagues: TodayLeague[]; updatedLabel: string }) {
  const [active, setActive] = useState(leagues[0]?.slug ?? "");
  const league = leagues.find((l) => l.slug === active) ?? leagues[0];
  if (!league) return null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-5">
        <h2 id="board-heading" className="font-display text-[clamp(44px,5.4vw,84px)] leading-[0.9] font-extrabold tracking-tight uppercase">
          Best price, every game
        </h2>
        <p className="mt-5 max-w-[42ch] text-[17px] leading-relaxed">
          We check every sportsbook in the odds feed and keep the best moneyline on each side. Tap a price to add it to your parlay slip.
        </p>
        <div role="tablist" aria-labelledby="board-heading" className="mt-8 flex gap-x-5 overflow-x-auto pb-1 [scroll-snap-type:x_mandatory] lg:flex-col lg:gap-1 lg:overflow-visible">
          {leagues.map((l) => {
            const on = l.slug === league.slug;
            return (
              <button
                key={l.slug}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setActive(l.slug)}
                className={`shrink-0 text-left font-display text-[26px] leading-[1.15] font-bold tracking-tight uppercase [scroll-snap-align:start] lg:text-[clamp(32px,3.2vw,52px)] ${
                  on ? "text-ink" : "text-ink-dim hover:text-ink"
                }`}
              >
                {l.label}
                {on && <span className="ml-3 align-middle text-accent">●</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative overflow-hidden bg-field lg:col-span-7 lg:min-h-[640px]">
        <div key={league.slug} data-ui className="board-sheet relative mx-4 mt-6 mb-0 bg-surface px-5 py-6 sm:mx-10 sm:mt-14 sm:max-w-[600px] sm:px-8">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-display text-3xl font-extrabold tracking-tight uppercase">{league.label}</span>
            <span className="text-sm text-ink-dim">{league.isToday ? "Today" : league.dayLabel}</span>
          </div>
          <ul className="mt-5 flex flex-col gap-6">
            {league.games.map((g) => (
              <li key={g.id}>
                <div className="flex items-baseline justify-between gap-3">
                  <Link href={gamePath(league.slug, g)} className="text-[15px] font-semibold hover:text-accent hover:underline">
                    {g.away} at {g.home}
                  </Link>
                  <span className="shrink-0 text-sm text-ink-dim tabular-nums">{formatEt(g.start)}</span>
                </div>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {g.sides.map((s) => (
                    <li key={s.label} className="flex items-center justify-between gap-3 rounded-lg bg-ground px-3 py-1.5 text-[15px]">
                      <span className="truncate">{s.label}</span>
                      <span className="flex shrink-0 items-center gap-3">
                        <span className="text-sm text-ink-dim">{bookLabel(s.book)}</span>
                        <SlipPriceButton
                          leg={{ key: `${gamePath(league.slug, g)}#h2h`, label: `${s.label} moneyline`, matchup: `${g.away} vs ${g.home}`, gamePath: gamePath(league.slug, g), decimal: s.decimal, book: s.book }}
                        >
                          {formatPrice(s.decimal, "american")}
                        </SlipPriceButton>
                      </span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 text-[15px]">
            <Link href={`/best-odds/${league.slug}`} className="font-semibold text-accent underline-offset-4 hover:underline">
              {league.more > 0 ? `All ${league.games.length + league.more} ${league.label} games, spreads and totals →` : `${league.label} spreads, totals and every book →`}
            </Link>
            <span className="text-sm text-ink-dim">{updatedLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
