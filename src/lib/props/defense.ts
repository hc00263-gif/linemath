/** What each NFL defense allows per game to each position, from nflverse weekly player stats (CC BY 4.0). */

export const POSITIONS = ["QB", "RB", "WR", "TE"] as const;
export type Position = (typeof POSITIONS)[number];

export const DEFENSE_COLUMNS: Record<Position, { key: string; label: string; fields: string[] }[]> = {
  QB: [
    { key: "pass", label: "Pass yards", fields: ["passing_yards"] },
    { key: "ptd", label: "Pass TDs", fields: ["passing_tds"] },
    { key: "rush", label: "Rush yards", fields: ["rushing_yards"] },
  ],
  RB: [
    { key: "rush", label: "Rush yards", fields: ["rushing_yards"] },
    { key: "recyd", label: "Rec yards", fields: ["receiving_yards"] },
    { key: "rec", label: "Catches", fields: ["receptions"] },
    { key: "td", label: "TDs", fields: ["rushing_tds", "receiving_tds"] },
  ],
  WR: [
    { key: "recyd", label: "Rec yards", fields: ["receiving_yards"] },
    { key: "rec", label: "Catches", fields: ["receptions"] },
    { key: "td", label: "TDs", fields: ["rushing_tds", "receiving_tds"] },
  ],
  TE: [
    { key: "recyd", label: "Rec yards", fields: ["receiving_yards"] },
    { key: "rec", label: "Catches", fields: ["receptions"] },
    { key: "td", label: "TDs", fields: ["rushing_tds", "receiving_tds"] },
  ],
};

export interface DefenseRow {
  team: string;
  games: number;
  /** Per-game averages by column key. */
  values: Record<string, number>;
}

export interface DefenseTable {
  season: number;
  week: number;
  updated: string;
  positions: Record<Position, DefenseRow[]>;
}

/** Splits one CSV line, honouring quoted cells (some headshot URLs contain commas). */
export function csvCells(line: string): string[] {
  const out: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === "," && !quoted) {
      out.push(cell);
      cell = "";
    } else cell += c;
  }
  out.push(cell);
  return out;
}

export function buildDefense(csv: string, season: number, updated: string): DefenseTable | null {
  const lines = csv.split(/\r?\n/).filter(Boolean);
  const header = csvCells(lines[0] ?? "");
  const at = (name: string) => header.indexOf(name);
  const [pos, opp, week, type] = ["position", "opponent_team", "week", "season_type"].map(at);
  if ([pos, opp, week, type].some((i) => i < 0)) return null;
  const weeks = new Map<string, Set<string>>();
  const sums = new Map<string, Record<string, number>>();
  let last = 0;
  for (const line of lines.slice(1)) {
    const c = csvCells(line);
    if (c[type] !== "REG" || !c[opp]) continue;
    last = Math.max(last, Number(c[week]) || 0);
    weeks.set(c[opp], (weeks.get(c[opp]) ?? new Set()).add(c[week]));
    const position = c[pos] as Position;
    if (!POSITIONS.includes(position)) continue;
    const key = `${position}:${c[opp]}`;
    const row = sums.get(key) ?? {};
    for (const col of DEFENSE_COLUMNS[position]) for (const f of col.fields) row[col.key] = (row[col.key] ?? 0) + (Number(c[at(f)]) || 0);
    sums.set(key, row);
  }
  if (weeks.size === 0) return null;
  const table = (position: Position): DefenseRow[] =>
    [...weeks]
      .map(([team, w]) => ({
        team,
        games: w.size,
        values: Object.fromEntries(DEFENSE_COLUMNS[position].map((col) => [col.key, Math.round(((sums.get(`${position}:${team}`)?.[col.key] ?? 0) / w.size) * 10) / 10])),
      }))
      .sort((a, b) => b.values[DEFENSE_COLUMNS[position][0].key] - a.values[DEFENSE_COLUMNS[position][0].key]);
  return { season, week: last, updated, positions: { QB: table("QB"), RB: table("RB"), WR: table("WR"), TE: table("TE") } };
}
