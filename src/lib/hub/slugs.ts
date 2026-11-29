/** Pure URL helpers for game and team pages. No server imports, so client components can use them. */
const ET_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" });

/** "Kansas City Chiefs" -> "kansas-city-chiefs". Accents are folded so URLs stay ASCII. */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseHubTime(iso: string): Date {
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
}

/** Stable, readable URL slug for one game: away-vs-home-YYYY-MM-DD (US Eastern date). */
export function gameSlug(game: { away: string; home: string; start: string }): string {
  return `${slugify(game.away)}-vs-${slugify(game.home)}-${ET_DAY.format(parseHubTime(game.start))}`;
}

export function gamePath(league: string, game: { away: string; home: string; start: string }): string {
  return `/best-odds/${league}/${gameSlug(game)}`;
}

export function teamPath(league: string, team: string): string {
  return `/teams/${league}/${slugify(team)}`;
}
