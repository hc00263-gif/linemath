"use client";

import { toggleLeg, useSlip, type SlipLeg } from "@/lib/slip";

/** A best-price pill that adds the pick to the bet slip. Pressed when the pick is in the slip. */
export function SlipPriceButton({ leg, children }: { leg: SlipLeg; children: React.ReactNode }) {
  const slip = useSlip();
  const active = slip.some((l) => l.key === leg.key && l.label === leg.label);
  return (
    <button
      type="button"
      onClick={() => toggleLeg(leg)}
      aria-pressed={active}
      title={active ? "Remove from parlay slip" : "Add to parlay slip"}
      className={`min-h-9 min-w-16 rounded-md px-2 py-1 text-center tabular-nums text-sm font-semibold transition-colors ${
        active ? "bg-accent text-accent-ink" : "bg-fill text-accent hover:bg-accent-soft"
      }`}
    >
      {children}
    </button>
  );
}
