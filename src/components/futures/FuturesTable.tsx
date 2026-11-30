import type { FuturesBoard } from "@/lib/futures/espn";

const fmtAmerican = (a: number) => (a > 0 ? `+${a}` : `${a}`);
const pct = (p: number) => `${(p * 100).toFixed(1)}%`;

/** The full championship board: price, the chance it implies, the fair chance without the margin, and the weekly move. */
export function FuturesTable({ board, weekAgo, limit }: { board: FuturesBoard; weekAgo?: Record<string, number> | null; limit?: number }) {
  const rows = limit ? board.rows.slice(0, limit) : board.rows;
  return (
    <div className="overflow-x-auto bg-surface">
      <table className="w-full min-w-[520px] text-left text-[16px]">
        <thead>
          <tr className="text-[14px] text-ink-dim">
            <th className="px-4 py-3 font-medium">Team</th>
            <th className="px-4 py-3 text-right font-medium">{board.book}</th>
            <th className="px-4 py-3 text-right font-medium">Implied</th>
            <th className="px-4 py-3 text-right font-medium">Fair chance</th>
            {weekAgo && <th className="px-4 py-3 text-right font-medium">A week ago</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const before = weekAgo?.[r.team];
            const shortened = before != null && before !== r.american && (r.american < before);
            return (
              <tr key={r.team} className="even:bg-ground">
                <td className="px-4 py-2.5">
                  <span className="mr-3 inline-block w-6 text-right text-ink-dim tabular-nums">{i + 1}</span>
                  <span className="font-semibold">{r.team}</span>
                </td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{fmtAmerican(r.american)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{pct(r.implied)}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{pct(r.fair)}</td>
                {weekAgo && (
                  <td className={`px-4 py-2.5 text-right tabular-nums ${before == null || before === r.american ? "text-ink-dim" : shortened ? "text-positive" : "text-negative"}`}>
                    {before == null ? "new" : before === r.american ? "same" : `${fmtAmerican(before)} ${shortened ? "↓" : "↑"}`}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
