"use client";

import { useEffect, useMemo, useState } from "react";
import { getHubLeague } from "@/lib/hub/leagues";
import { formatEt, formatPrice } from "@/lib/hub/format";
import { pickPoints } from "@/lib/pickem/rules";
import type { Pick, SlateGame } from "@/lib/pickem/store";

const TOKEN_KEY = "linemath:pickem:token";

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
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

interface Me {
  player: { nickname: string };
  picks: Pick[];
  points: number;
}

/** Join with a nickname, then tap a team on each game. Picks lock at kickoff. */
export function PickemClient({ games }: { games: SlateGame[] }) {
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [nickname, setNickname] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [league, setLeague] = useState<string>("all");

  useEffect(() => {
    const t = readToken();
    if (!t) return;
    void call<Me>({ action: "me", token: t }).then((res) => {
      if (res.ok) {
        setToken(t);
        setMe(res.data);
      }
    });
  }, []);

  const picked = useMemo(() => new Map((me?.picks ?? []).map((p) => [p.gameKey, p])), [me]);
  const leagues = useMemo(() => [...new Set(games.map((g) => g.league))], [games]);
  const shown = league === "all" ? games : games.filter((g) => g.league === league);

  async function joinContest(e: React.FormEvent) {
    e.preventDefault();
    setBusy("join");
    setMessage(null);
    const res = await call<{ token: string; player: { nickname: string } }>({ action: "join", nickname });
    setBusy(null);
    if (!res.ok) return setMessage(res.error);
    try {
      localStorage.setItem(TOKEN_KEY, res.data.token);
    } catch {
      setMessage("Your browser blocked storage, so this nickname only lasts until you close the tab.");
    }
    setToken(res.data.token);
    setMe({ player: res.data.player, picks: [], points: 0 });
    window.dispatchEvent(new Event("pickem:token"));
  }

  async function choose(game: SlateGame, team: string) {
    if (!token) return;
    const current = picked.get(game.gameKey);
    setBusy(game.gameKey);
    setMessage(null);
    const res =
      current?.team === team
        ? await call({ action: "unpick", token, gameKey: game.gameKey })
        : await call<{ pick: Pick }>({ action: "pick", token, league: game.league, game: game.slug, team });
    setBusy(null);
    if (!res.ok) return setMessage(res.error);
    const refreshed = await call<Me>({ action: "me", token });
    if (refreshed.ok) setMe(refreshed.data);
  }

  return (
    <div className="flex flex-col gap-5">
      {!me ? (
        <form id="join" onSubmit={joinContest} className="flex scroll-mt-24 flex-col gap-3 rounded-lg bg-surface p-4">
          <label htmlFor="pickem-nickname" className="font-semibold">
            Choose a nickname to join
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="pickem-nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              autoComplete="off"
              placeholder="e.g. LineShopper"
              className="min-w-0 flex-1 rounded-lg border border-line bg-ground px-3 py-2 text-base focus:border-accent focus:outline-none"
            />
            <button type="submit" disabled={busy === "join"} className="rounded-lg bg-accent px-4 py-2 font-semibold text-accent-ink disabled:opacity-50">
              {busy === "join" ? "Joining…" : "Join"}
            </button>
          </div>
          <p className="text-[13px] text-ink-dim">
            Shown publicly on the leaderboard. No email, no password: your spot is saved in this browser. Keep it friendly, or it will be removed.
          </p>
        </form>
      ) : (
        <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-surface p-4">
          <p>
            Playing as <strong>{me.player.nickname}</strong>
          </p>
          <p className="tabular-nums text-sm">
            {me.picks.length} pick{me.picks.length === 1 ? "" : "s"} · <span className="text-accent">{me.points.toFixed(2)} pts</span>
          </p>
        </div>
      )}

      {message && (
        <p role="status" className="rounded-lg border border-negative/40 bg-negative-soft px-3 py-2 text-sm">
          {message}
        </p>
      )}

      {leagues.length > 1 && (
        <div role="tablist" aria-label="League" className="flex flex-wrap gap-1.5">
          {["all", ...leagues].map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={league === l}
              onClick={() => setLeague(l)}
              className={`min-h-9 rounded-lg border px-3 py-1.5 text-sm font-medium ${league === l ? "border-accent/60 bg-fill text-ink" : "border-line text-ink-dim hover:text-ink"}`}
            >
              {l === "all" ? "All" : (getHubLeague(l)?.label ?? l)}
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <p className="rounded-lg bg-surface p-4 text-sm text-ink-dim">No open games left this week. A new contest starts Monday.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((g) => {
            const mine = picked.get(g.gameKey);
            return (
              <li key={g.gameKey} className="rounded-lg bg-surface p-4">
                <div className="mb-2 flex items-baseline justify-between gap-2 tabular-nums text-[13px] text-ink-dim">
                  <span>{getHubLeague(g.league)?.label ?? g.league}</span>
                  <span>{formatEt(g.start)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[g.away, g.home].map((team) => {
                    const active = mine?.team === team;
                    const price = g.prices[team];
                    return (
                      <button
                        key={team}
                        type="button"
                        disabled={!token || busy === g.gameKey}
                        onClick={() => choose(g, team)}
                        aria-pressed={active}
                        className={`flex min-h-14 flex-col items-start rounded-lg border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed ${
                          active ? "border-accent bg-accent-soft" : "border-line enabled:hover:border-accent/60"
                        } ${!token ? "opacity-70" : ""}`}
                      >
                        <span className="font-medium">{team}</span>
                        <span className="tabular-nums text-[13px] text-ink-dim">
                          {formatPrice(price, "american")} · win = {pickPoints(price).toFixed(2)} pts
                        </span>
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {me && me.picks.some((p) => p.result) && (
        <section className="flex flex-col gap-2">
          <h2 className="text-base font-semibold">Graded picks</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {me.picks
              .filter((p) => p.result)
              .map((p) => (
                <li key={p.gameKey} className="flex justify-between gap-3">
                  <span>
                    {p.team} <span className="text-ink-dim">({p.away} at {p.home})</span>
                  </span>
                  <span className={p.result === "win" ? "text-positive" : p.result === "loss" ? "text-negative" : "text-ink-dim"}>
                    {p.result === "win" ? `+${pickPoints(p.decimal).toFixed(2)}` : p.result === "loss" ? "0" : "void"}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}
