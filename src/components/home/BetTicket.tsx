"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { americanToFractional } from "@/lib/odds/convert";
import { formatCurrency, formatFractional } from "@/lib/odds/format";
import { parsePositive, tryParseOdds } from "@/lib/odds/tryParse";

const PRESETS = ["-110", "+150", "-250", "+400"];

/**
 * The hero's live object: a sportsbook ticket that reprints as you type a line and a stake, with the
 * numbers a real ticket leaves off (true odds and the win rate you need to break even).
 */
export function BetTicket() {
  const id = useId();
  const [line, setLine] = useState("-110");
  const [stakeText, setStakeText] = useState("100");
  const odds = tryParseOdds(line, "american");
  const stake = parsePositive(stakeText);
  const valid = odds !== null && stake !== null;
  const toWin = valid ? stake * (odds.decimal - 1) : null;
  const payout = valid ? stake * odds.decimal : null;

  const rows: [string, string][] = odds
    ? [
        ["Decimal odds", odds.decimal.toFixed(2)],
        ["Fractional", formatFractional(americanToFractional(odds.american))],
        ["Win rate to break even", `${odds.implied.toFixed(2)}%`],
      ]
    : [];

  return (
    <div data-ui className="relative w-full max-w-[380px] bg-surface text-ink [clip-path:polygon(0_10px,4%_0,8%_10px,12%_0,16%_10px,20%_0,24%_10px,28%_0,32%_10px,36%_0,40%_10px,44%_0,48%_10px,52%_0,56%_10px,60%_0,64%_10px,68%_0,72%_10px,76%_0,80%_10px,84%_0,88%_10px,92%_0,96%_10px,100%_0,100%_100%,0_100%)]">
      <div className="px-6 pt-8 pb-7">
        <div className="flex items-baseline justify-between">
          <span className="font-display text-2xl font-extrabold tracking-tight uppercase">Straight bet</span>
          <span className="text-sm text-ink-dim">Moneyline</span>
        </div>

        <div className="mt-5 grid grid-cols-[1fr_0.9fr] gap-3">
          <label htmlFor={`${id}-line`} className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink-dim">Your line</span>
            <input
              id={`${id}-line`}
              inputMode="text"
              autoComplete="off"
              value={line}
              onChange={(e) => setLine(e.target.value)}
              aria-invalid={odds === null}
              className="h-14 w-full rounded-lg bg-field px-3 font-display text-4xl font-bold tracking-tight tabular-nums outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          <label htmlFor={`${id}-stake`} className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink-dim">Stake</span>
            <span className="flex h-14 items-center rounded-lg bg-field px-3 focus-within:ring-2 focus-within:ring-accent">
              <span className="font-display text-2xl font-bold text-ink-dim">$</span>
              <input
                id={`${id}-stake`}
                inputMode="decimal"
                autoComplete="off"
                value={stakeText}
                onChange={(e) => setStakeText(e.target.value)}
                aria-invalid={stake === null}
                className="w-full bg-transparent pl-1 font-display text-4xl font-bold tracking-tight tabular-nums outline-none"
              />
            </span>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Try a line">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setLine(p)}
              aria-pressed={line === p}
              className={`min-h-9 rounded-full px-3 text-sm font-semibold tabular-nums ${
                line === p ? "bg-ink text-ground" : "bg-field text-ink hover:bg-accent-soft"
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="mt-6 bg-ink px-5 py-4 text-ground" aria-live="polite">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[15px]">To win</span>
            <span className="font-display text-4xl font-bold tracking-tight tabular-nums text-accent-on-ink">
              {toWin !== null ? formatCurrency(toWin) : "—"}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-3 text-[15px]">
            <span>Total payout</span>
            <span className="font-semibold tabular-nums">{payout !== null ? formatCurrency(payout) : "—"}</span>
          </div>
        </div>

        <dl className="mt-4 flex flex-col gap-2 text-[15px]">
          {odds ? (
            rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-ink-dim">{k}</dt>
                <dd className="font-semibold tabular-nums">{v}</dd>
              </div>
            ))
          ) : (
            <p className="text-negative">Type American odds like -110 or +150.</p>
          )}
        </dl>

        <Link href="/odds-converter" className="mt-6 inline-block text-[15px] font-semibold text-accent underline-offset-4 hover:underline">
          Every format in the odds converter →
        </Link>
      </div>
    </div>
  );
}
