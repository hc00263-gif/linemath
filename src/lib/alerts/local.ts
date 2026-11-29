"use client";

/** What this browser remembers about its own alerts, so it can show and remove them. */
export interface LocalAlert {
  id: string;
  key: string;
  label: string;
  target: number;
  gamePath: string;
  matchup: string;
  endpoint: string;
}

const KEY = "linemath:alerts:v1";

export function readLocalAlerts(): LocalAlert[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as LocalAlert[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function writeLocalAlerts(list: LocalAlert[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(-50)));
  } catch {
    // Private mode or storage full: the alert still exists server-side, we just can't list it here.
  }
}

export function sideKey(market: string, selection: string, point: number | null): string {
  return `${market}|${selection}|${point ?? ""}`;
}
