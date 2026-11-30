import type { LineSnap } from "@/lib/hub/history";
import { formatEt, formatPrice } from "@/lib/hub/format";

const W = 640;
const H = 220;
const PAD = { l: 44, r: 16, t: 16, b: 28 };

function fmtPoint(p: number): string {
  return p > 0 ? `+${p}` : `${p}`;
}

/**
 * How a game's line moved since we first saw it: the fair (no-vig) win chance for each team over time,
 * and an opened / now table for the moneyline, spread and total. Drawn as plain SVG on the server.
 */
export function LineMovement({ history, home, away }: { history: LineSnap[]; home: string; away: string }) {
  const withFair = history.filter((s) => s.fair?.[home] != null);
  const first = history[0];
  const last = history.at(-1);

  if (!first || !last) {
    return <p className="text-[17px]">We start charting this game the next time the odds update. Check back after the next refresh.</p>;
  }

  const times = withFair.map((s) => new Date(s.t).getTime());
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const probs = withFair.flatMap((s) => [s.fair![home], s.fair![away]]);
  const lo = Math.max(0, Math.floor((Math.min(...probs) - 0.03) * 20) / 20);
  const hi = Math.min(1, Math.ceil((Math.max(...probs) + 0.03) * 20) / 20);
  const x = (t: number) => PAD.l + (t1 === t0 ? (W - PAD.l - PAD.r) : ((t - t0) / (t1 - t0)) * (W - PAD.l - PAD.r));
  const y = (p: number) => PAD.t + (1 - (p - lo) / (hi - lo || 1)) * (H - PAD.t - PAD.b);
  const path = (team: string) =>
    withFair.map((s, i) => `${i === 0 ? "M" : "L"}${x(new Date(s.t).getTime()).toFixed(1)},${y(s.fair![team]).toFixed(1)}`).join(" ") +
    (withFair.length === 1 ? ` L${(W - PAD.r).toFixed(1)},${y(withFair[0].fair![team]).toFixed(1)}` : "");
  const ticks = [lo, (lo + hi) / 2, hi];

  const rows: { label: string; open: string; now: string }[] = [];
  for (const team of [away, home]) {
    if (first.ml?.[team] && last.ml?.[team]) rows.push({ label: `${team} moneyline`, open: formatPrice(first.ml[team], "american"), now: formatPrice(last.ml[team], "american") });
  }
  if (first.sp && last.sp) rows.push({ label: `${home} spread`, open: `${fmtPoint(first.sp.point)} (${formatPrice(first.sp.decimal, "american")})`, now: `${fmtPoint(last.sp.point)} (${formatPrice(last.sp.decimal, "american")})` });
  if (first.tot && last.tot) rows.push({ label: "Total", open: `${first.tot.point}`, now: `${last.tot.point}` });

  return (
    <div className="flex flex-col gap-6">
      {withFair.length > 0 && (
        <figure data-ui className="bg-surface p-4 sm:p-6">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Fair win chance over time: ${away} and ${home}`}>
            {ticks.map((p) => (
              <g key={p}>
                <line x1={PAD.l} x2={W - PAD.r} y1={y(p)} y2={y(p)} stroke="currentColor" strokeOpacity="0.12" />
                <text x={PAD.l - 8} y={y(p) + 4} textAnchor="end" fontSize="12" fill="currentColor" opacity="0.7">
                  {Math.round(p * 100)}%
                </text>
              </g>
            ))}
            <path d={path(away)} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
            <path d={path(home)} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
            <text x={PAD.l} y={H - 8} fontSize="12" fill="currentColor" opacity="0.7">
              {formatEt(withFair[0].t)}
            </text>
            <text x={W - PAD.r} y={H - 8} fontSize="12" textAnchor="end" fill="currentColor" opacity="0.7">
              {formatEt(withFair.at(-1)!.t)}
            </text>
          </svg>
          <figcaption className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
            <span>
              <span className="mr-2 inline-block h-1 w-5 align-middle bg-ink" />
              {away} {Math.round(withFair.at(-1)!.fair![away] * 100)}%
            </span>
            <span>
              <span className="mr-2 inline-block h-1 w-5 align-middle bg-accent" />
              {home} {Math.round(withFair.at(-1)!.fair![home] * 100)}%
            </span>
            <span className="text-ink-dim">Fair win chance with the margin removed</span>
          </figcaption>
        </figure>
      )}

      {rows.length > 0 && (
        <table className="w-full text-left text-[16px]">
          <thead>
            <tr className="text-[14px] text-ink-dim">
              <th className="py-1.5 font-medium">Line</th>
              <th className="py-1.5 pr-3 text-right font-medium">First seen</th>
              <th className="py-1.5 text-right font-medium">Now</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="even:bg-field">
                <td className="py-2 pr-3">{r.label}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{r.open}</td>
                <td className={`py-2 text-right tabular-nums ${r.open !== r.now ? "font-semibold" : ""}`}>{r.now}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="text-[15px] text-ink-dim">
        First seen {formatEt(first.t)}, {history.length} {history.length === 1 ? "update" : "updates"} since. Best price at any book we track; the
        chart only moves when a line changes.
      </p>
    </div>
  );
}
