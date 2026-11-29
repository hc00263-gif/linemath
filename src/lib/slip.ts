"use client";

import { useSyncExternalStore } from "react";

/** One pick in the bet slip, captured with the best price at the moment it was added. */
export interface SlipLeg {
  /** gamePath + market: one leg per market per game. */
  key: string;
  label: string;
  matchup: string;
  gamePath: string;
  decimal: number;
  book: string;
}

export const MAX_SLIP_LEGS = 12;
const STORAGE_KEY = "linemath:slip:v1";
const EMPTY: SlipLeg[] = [];

let cache: SlipLeg[] | null = null;
const listeners = new Set<() => void>();

function read(): SlipLeg[] {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    cache = Array.isArray(parsed) ? (parsed as SlipLeg[]).filter((l) => l && typeof l.decimal === "number" && l.decimal > 1) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: SlipLeg[]): void {
  cache = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the slip still works for this page view.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSlip(): SlipLeg[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** Adds a leg, replacing any leg already in the slip for the same game and market; removes it if it's the same pick. */
export function toggleLeg(leg: SlipLeg): void {
  const current = read();
  const same = current.find((l) => l.key === leg.key);
  if (same && same.label === leg.label) {
    write(current.filter((l) => l.key !== leg.key));
    return;
  }
  const rest = current.filter((l) => l.key !== leg.key);
  if (rest.length >= MAX_SLIP_LEGS) return;
  write([...rest, leg]);
}

export function removeLeg(key: string): void {
  write(read().filter((l) => l.key !== key));
}

export function clearSlip(): void {
  write([]);
}

export function toAmerican(decimal: number): number {
  return decimal >= 2 ? Math.round((decimal - 1) * 100) : Math.round(-100 / (decimal - 1));
}

/** Parlay calculator link that reopens these legs. */
export function parlayHref(legs: SlipLeg[], stake = 10): string {
  const odds = legs.map((l) => {
    const a = toAmerican(l.decimal);
    return a > 0 ? `+${a}` : `${a}`;
  });
  const params = new URLSearchParams({ legs: odds.join(","), stake: String(stake), fmt: "american" });
  return `/parlay-calculator?${params.toString()}`;
}
