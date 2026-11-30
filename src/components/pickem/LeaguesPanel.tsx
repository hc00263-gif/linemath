"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { League } from "@/lib/pickem/leagues";

const TOKEN_KEY = "linemath:pickem:token";
export const INVITE_KEY = "linemath:pickem:invite";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function call<T>(body: Record<string, unknown>): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch("/api/pickem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    return res.ok ? { ok: true, data: data as T } : { ok: false, error: data.error ?? "Something went wrong." };
  } catch {
    return { ok: false, error: "Couldn't reach LineMath. Check your connection." };
  }
}

/** Your private leagues: create one, join with a code, and open each league's standings. */
export function LeaguesPanel() {
  const [token, setToken] = useState<string | null>(null);
  const [leagues, setLeagues] = useState<League[] | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async (t: string) => {
    const res = await call<{ leagues: League[] }>({ action: "me", token: t });
    if (res.ok) setLeagues(res.data.leagues ?? []);
  }, []);

  useEffect(() => {
    async function load() {
      const t = read(TOKEN_KEY);
      setToken(t);
      if (!t) return;
      // An invite opened before joining the pick'em is redeemed as soon as there is a player.
      const invite = read(INVITE_KEY);
      if (invite) {
        const res = await call<{ league: League }>({ action: "league-join", token: t, code: invite });
        try {
          localStorage.removeItem(INVITE_KEY);
        } catch {}
        if (res.ok) setMessage(`You're in: ${res.data.league.name}`);
      }
      await refresh(t);
    }
    void load();
    window.addEventListener("pickem:token", load);
    return () => window.removeEventListener("pickem:token", load);
  }, [refresh]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setMessage(null);
    const res = await call<{ league: League }>({ action: "league-create", token, name });
    setBusy(false);
    if (!res.ok) return setMessage(res.error);
    setName("");
    setMessage(`Created ${res.data.league.name}. Share the invite link from its page.`);
    await refresh(token);
  }

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setMessage(null);
    const res = await call<{ league: League }>({ action: "league-join", token, code });
    setBusy(false);
    if (!res.ok) return setMessage(res.error);
    setCode("");
    setMessage(`You're in: ${res.data.league.name}`);
    await refresh(token);
  }

  if (!token) {
    return (
      <p className="text-[17px]">
        Pick a nickname above to play, then start a private league and send your friends the link. Everyone plays the same games; your league
        page ranks just you and them.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {leagues && leagues.length > 0 && (
        <ul className="flex flex-col">
          {leagues.map((l) => (
            <li key={l.code}>
              <Link href={`/pickem/league/${l.code}`} className="group flex items-baseline justify-between gap-4 py-2 font-display text-[28px] leading-tight font-bold tracking-tight uppercase hover:text-accent">
                {l.name}
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form onSubmit={create} className="flex flex-col gap-3 rounded-lg bg-surface p-5">
          <label htmlFor="league-name" className="text-[17px] font-semibold">
            Start a league
          </label>
          <input
            id="league-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            autoComplete="off"
            placeholder="e.g. Office Sharps"
            className="rounded-lg border border-line bg-ground px-3 py-2.5 text-[16px] focus:border-accent focus:outline-none"
          />
          <button type="submit" disabled={busy || name.trim().length < 3} className="press min-h-11 self-start rounded-full bg-accent px-5 text-[15px] font-semibold text-accent-ink disabled:opacity-50">
            Create league
          </button>
        </form>
        <form onSubmit={join} className="flex flex-col gap-3 rounded-lg bg-surface p-5">
          <label htmlFor="league-code" className="text-[17px] font-semibold">
            Join with a code
          </label>
          <input
            id="league-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={8}
            autoComplete="off"
            placeholder="6 letters, e.g. K7PQ2X"
            className="rounded-lg border border-line bg-ground px-3 py-2.5 text-[16px] tracking-widest uppercase focus:border-accent focus:outline-none"
          />
          <button type="submit" disabled={busy || code.trim().length < 6} className="press min-h-11 self-start rounded-full bg-ink px-5 text-[15px] font-semibold text-ground disabled:opacity-50">
            Join league
          </button>
        </form>
      </div>
      {message && (
        <p role="status" className="text-[16px]">
          {message}
        </p>
      )}
    </div>
  );
}
