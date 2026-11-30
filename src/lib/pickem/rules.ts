/** Pure rules for the free pick'em: weeks, scoring, and nickname checks. No I/O. */

const ET_PARTS = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short" });
const DAY_INDEX: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

function etParts(d: Date): { y: number; m: number; day: number; dow: number } {
  const parts = Object.fromEntries(ET_PARTS.formatToParts(d).map((p) => [p.type, p.value]));
  return { y: Number(parts.year), m: Number(parts.month), day: Number(parts.day), dow: DAY_INDEX[parts.weekday] };
}

/** Contest weeks run Monday to Sunday, US Eastern. The id is that Monday's date, YYYY-MM-DD. */
export function weekId(d: Date): string {
  const { y, m, day, dow } = etParts(d);
  const monday = new Date(Date.UTC(y, m - 1, day - dow));
  return monday.toISOString().slice(0, 10);
}

export function previousWeekId(id: string): string {
  const d = new Date(`${id}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 7);
  return d.toISOString().slice(0, 10);
}

export function weekLabel(id: string): string {
  const start = new Date(`${id}T12:00:00Z`);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  const f = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return `${f.format(start)} – ${f.format(end)}`;
}

/**
 * Points for a correct pick: the profit a $10 bet would have made at the best price when the pick
 * was made. Underdogs pay more, exactly like a real line, so the contest teaches price as well as picks.
 */
export function pickPoints(decimal: number): number {
  return Math.round((decimal - 1) * 10 * 100) / 100;
}

export const NICKNAME_MIN = 3;
export const NICKNAME_MAX = 20;

const RESERVED = ["admin", "administrator", "linemath", "moderator", "mod", "support", "official", "staff", "system", "null", "undefined"];

/** Deliberately short; matched after folding leetspeak and stripping separators. */
const BLOCKED = [
  "fuck", "shit", "cunt", "bitch", "whore", "slut", "nigg", "fag", "retard", "rape", "nazi", "hitler", "kkk",
  "porn", "cock", "dick", "pussy", "twat", "wank", "spic", "chink", "kike", "tranny", "dyke",
];

function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/[0]/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/[3]/g, "e")
    .replace(/[4@]/g, "a")
    .replace(/[5$]/g, "s")
    .replace(/[7]/g, "t")
    .replace(/[^a-z]/g, "");
}

/** Blocked words short enough to appear inside ordinary words ("spicy", "Dickson"): matched as whole words only. */
const WHOLE_WORD_ONLY = new Set(["spic", "cock", "dick", "rape", "fag", "dyke", "kike", "twat", "wank", "nazi", "kkk", "porn"]);

/** True when free text (a league name) contains a link, a blocked word, or impersonates the site. */
export function isBlockedText(text: string): boolean {
  if (/(https?|www\.|\.com|\.net|\.io)/i.test(text)) return true;
  const words = text.split(/[\s'&.\-?]+/).map(fold).filter(Boolean);
  const joined = words.join("");
  for (const w of BLOCKED) {
    if (WHOLE_WORD_ONLY.has(w) ? words.some((x) => x === w || x === `${w}s`) : joined.includes(w)) return true;
  }
  return ["linemath", "official", "admin", "moderator"].some((w) => joined.includes(w));
}

export type NicknameCheck = { ok: true; nickname: string; key: string } | { ok: false; error: string };

/** Validates a public nickname. `key` is the case-folded form used for uniqueness. */
export function checkNickname(raw: unknown): NicknameCheck {
  if (typeof raw !== "string") return { ok: false, error: "Pick a nickname." };
  const nickname = raw.trim().replace(/\s+/g, " ");
  if (nickname.length < NICKNAME_MIN || nickname.length > NICKNAME_MAX) {
    return { ok: false, error: `Nicknames are ${NICKNAME_MIN}–${NICKNAME_MAX} characters.` };
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9 _.-]*$/.test(nickname)) return { ok: false, error: "Use letters, numbers, spaces, dots, dashes or underscores." };
  if (/(https?|www\.|\.com|\.net|\.io)/i.test(nickname)) return { ok: false, error: "Nicknames can't contain links." };
  const folded = fold(nickname);
  if (RESERVED.includes(folded)) return { ok: false, error: "That nickname is reserved." };
  if (BLOCKED.some((w) => folded.includes(w))) return { ok: false, error: "Please choose a different nickname." };
  return { ok: true, nickname, key: nickname.toLowerCase().replace(/[ _.-]+/g, "") };
}
