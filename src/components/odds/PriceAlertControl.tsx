"use client";

import { useState, useSyncExternalStore } from "react";
import { ensurePushSubscription, pushSupported } from "@/lib/pushClient";
import { readLocalAlerts, sideKey, writeLocalAlerts, type LocalAlert } from "@/lib/alerts/local";
import { formatPrice } from "@/lib/hub/format";
import type { MarketKey } from "@/lib/hub/types";

/** Suggest a target about 4% better than today's best price, rounded to a multiple of 5. */
export function suggestTarget(bestDecimal: number): string {
  const better = bestDecimal * 1.04;
  if (better >= 2) return `+${Math.ceil(((better - 1) * 100) / 5) * 5}`;
  return `${Math.ceil(-100 / (better - 1) / 5) * 5}`;
}

const noop = () => () => {};

export interface PriceAlertControlProps {
  league: string;
  game: string;
  gamePath: string;
  matchup: string;
  market: MarketKey;
  selection: string;
  point: number | null;
  label: string;
  bestDecimal: number;
}

/** "Alert me" for one side of a game: a push notification when the best price reaches the target. */
export function PriceAlertControl(props: PriceAlertControlProps) {
  const key = `${props.gamePath}#${sideKey(props.market, props.selection, props.point)}`;
  const supported = useSyncExternalStore(noop, pushSupported, () => false);
  const [alerts, setAlerts] = useState<LocalAlert[] | null>(null);
  const list = alerts ?? (typeof window === "undefined" ? [] : readLocalAlerts());
  const existing = list.find((a) => a.key === key);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(() => suggestTarget(props.bestDecimal));
  const [status, setStatus] = useState<{ busy: boolean; message?: string }>({ busy: false });

  if (!supported) return null;

  async function create() {
    setStatus({ busy: true });
    const push = await ensurePushSubscription();
    if (!push.ok) {
      setStatus({
        busy: false,
        message: push.reason === "denied" ? "Notifications are blocked for this site in your browser settings." : "This browser can't receive alerts.",
      });
      return;
    }
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscription: push.subscription,
          league: props.league,
          game: props.game,
          market: props.market,
          selection: props.selection,
          point: props.point,
          target: Number(target.replace("+", "")),
        }),
      });
      const data = (await res.json()) as { alert?: { id: string; target: number }; error?: string };
      if (!res.ok || !data.alert) {
        setStatus({ busy: false, message: data.error ?? "Couldn't set the alert." });
        return;
      }
      const next = [
        ...readLocalAlerts().filter((a) => a.key !== key),
        {
          id: data.alert.id,
          key,
          label: props.label,
          target: data.alert.target,
          gamePath: props.gamePath,
          matchup: props.matchup,
          endpoint: push.subscription.endpoint ?? "",
        },
      ];
      writeLocalAlerts(next);
      setAlerts(next);
      setOpen(false);
      setStatus({ busy: false });
    } catch {
      setStatus({ busy: false, message: "Couldn't set the alert. Check your connection." });
    }
  }

  async function remove(alert: LocalAlert) {
    setStatus({ busy: true });
    try {
      await fetch("/api/alerts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: alert.id, endpoint: alert.endpoint }),
      });
    } catch {
      // Removing locally anyway; the server drops alerts once the game starts.
    }
    const next = readLocalAlerts().filter((a) => a.id !== alert.id);
    writeLocalAlerts(next);
    setAlerts(next);
    setStatus({ busy: false });
  }

  if (existing) {
    return (
      <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-ink-dim">
        <span className="text-positive">Alert set at {existing.target > 0 ? `+${existing.target}` : existing.target} or better</span>
        <button type="button" onClick={() => remove(existing)} disabled={status.busy} className="underline underline-offset-2 hover:text-ink">
          Remove
        </button>
      </p>
    );
  }

  return (
    <div className="mt-1.5 text-[13px] text-ink-dim">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-8 items-center gap-1 underline-offset-2 hover:text-ink hover:underline">
          <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-current">
            <path d="M10 2a5 5 0 0 0-5 5v3.6L3.3 13.3A1 1 0 0 0 4.1 15h11.8a1 1 0 0 0 .8-1.7L15 10.6V7a5 5 0 0 0-5-5Zm0 17a2.5 2.5 0 0 0 2.4-2h-4.8A2.5 2.5 0 0 0 10 19Z" />
          </svg>
          Price alert
        </button>
      ) : (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <label htmlFor={`alert-${key}`}>Notify me at</label>
          <input
            id={`alert-${key}`}
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            inputMode="numeric"
            className="w-20 rounded-md border border-line bg-surface px-2 py-1 tabular-nums text-sm text-ink focus:border-accent focus:outline-none"
          />
          <span>or better (now {formatPrice(props.bestDecimal, "american")})</span>
          <button type="submit" disabled={status.busy} className="rounded-md bg-accent px-2.5 py-1 font-semibold text-accent-ink disabled:opacity-50">
            {status.busy ? "Setting…" : "Set alert"}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="hover:text-ink">
            Cancel
          </button>
        </form>
      )}
      {status.message && (
        <p role="status" className="mt-1 text-negative">
          {status.message}
        </p>
      )}
    </div>
  );
}
