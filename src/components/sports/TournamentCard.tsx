import { TennisMajor } from "@/lib/sports/types";
import { formatDateRange } from "@/lib/sports/format";

export function TournamentCard({ major }: { major: TennisMajor }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg bg-surface p-4">
      <div className="flex flex-col gap-1">
        <span className="text-[14px] text-ink-dim">
          Tennis · {major.tour}
        </span>
        <span className="font-medium">{major.name}</span>
        <span className="text-sm text-ink-dim">{major.location}</span>
      </div>
      <span className="tabular-nums text-sm font-semibold">
        {formatDateRange(major.startDate, major.endDate)}
      </span>
    </div>
  );
}
