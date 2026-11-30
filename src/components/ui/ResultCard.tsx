export type ResultTone = "neutral" | "positive" | "negative";

export interface ResultCardRow {
  label: string;
  value: string;
  emphasis?: boolean;
  tone?: ResultTone;
}

export interface ResultCardProps {
  primary: { label: string; value: string; tone?: ResultTone };
  rows?: ResultCardRow[];
  note?: string;
}

const TONE_CLASS: Record<ResultTone, string> = {
  neutral: "text-ink",
  positive: "text-positive",
  negative: "text-negative",
};

/**
 * Big, instant result display — no submit button, computed live on every keystroke by
 * the calculator that renders it. Reserves its own height so results appearing/changing
 * never shifts layout (CLS). `tone` is semantic — reserve "positive" for a genuine gain
 * (profit, guaranteed cash), never as decoration.
 */
export function ResultCard({ primary, rows, note }: ResultCardProps) {
  return (
    <div className="rounded-lg bg-field p-5" aria-live="polite">
      <div className="text-[15px] font-medium text-ink-dim">{primary.label}</div>
      <div className={`mt-1 font-display text-5xl leading-none font-bold tracking-tight tabular-nums ${TONE_CLASS[primary.tone ?? "neutral"]}`}>
        {primary.value}
      </div>
      {rows && rows.length > 0 && (
        <dl className="mt-5 flex flex-col gap-2">
          {rows.map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-4">
              <dt className="text-[15px] text-ink-dim">{row.label}</dt>
              <dd className={`tabular-nums ${row.emphasis ? "text-[17px] font-semibold" : "text-[15px] font-medium"} ${TONE_CLASS[row.tone ?? "neutral"]}`}>
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {note && <p className="mt-4 text-[14px] leading-relaxed text-ink-dim">{note}</p>}
    </div>
  );
}
