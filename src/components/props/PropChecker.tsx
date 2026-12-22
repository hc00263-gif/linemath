"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { tryParseOdds } from "@/lib/odds/tryParse";
import { formatAmerican } from "@/lib/odds/format";
import { formatEt } from "@/lib/hub/format";
import { Segmented } from "@/components/ui/Segmented";
import { ShareButton } from "@/components/ui/ShareButton";
import { PROP_LEAGUES, STATS, hitRate, isPropLeague, median, plausibleRange, type PropLeague, type Side } from "@/lib/props/stats";
import type { PlayerProps, SlateGame } from "@/lib/props/espn";
import { recordUse } from "@/lib/usage/client";

const fieldClass = "h-12 w-full rounded-lg border border-line bg-surface px-3 text-[17px] tabular-nums text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";
const pct = (x: number) => `${Math.round(x * 100)}%`;
const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "numeric", day: "numeric", timeZone: "America/New_York" });

type Found = { id: string; name: string; detail: string };

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
  return data as T;
}

/** Pick a player, a stat and a line; see how often they cleared it and what win rate the price needs. */
export function PropChecker() {
  const id = useId();
  const [league, setLeague] = useState<PropLeague>("nba");
  const [slate, setSlate] = useState<{ league: PropLeague; games: SlateGame[] } | null>(null);
  const [query, setQuery] = useState("");
  const [remote, setRemote] = useState<{ q: string; players: { id: string; name: string }[] }>({ q: "", players: [] });
  const [player, setPlayer] = useState<PlayerProps | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [stat, setStat] = useState("");
  const [lineText, setLineText] = useState("");
  const [side, setSide] = useState<Side>("over");
  const [priceText, setPriceText] = useState("-110");

  function applyStat(p: PlayerProps, key: string, nextSide: Side) {
    const posted = p.lines.find((l) => l.stat === key);
    const mid = median(p.games.map((g) => g.values[key]).filter((v) => v !== undefined));
    setStat(key);
    setLineText(String(posted?.line ?? (mid === null ? "" : Math.max(0.5, Math.floor(mid) + 0.5))));
    const price = nextSide === "over" ? posted?.over : posted?.under;
    setPriceText(price ? formatAmerican(price) : "-110");
  }

  async function open(l: PropLeague, playerId: string, preset?: URLSearchParams) {
    setStatus("loading");
    setQuery("");
    try {
      const { player: p } = await getJson<{ player: PlayerProps }>(`/api/props/player?league=${l}&id=${playerId}`);
      const available = STATS[l].filter((s) => p.games.some((g) => g.values[s.key] !== undefined));
      const wanted = preset?.get("stat");
      // NFL players open on the yardage they mostly get: passing for a quarterback, receiving for a wideout.
      const yards = (key: string) => p.games.reduce((sum, g) => sum + (g.values[key] ?? 0), 0);
      const main = l === "nfl" ? ["passyd", "rushyd", "recyd"].sort((a, b) => yards(b) - yards(a))[0] : undefined;
      const first =
        available.find((s) => s.key === wanted) ??
        available.find((s) => s.key === main) ?? available.find((s) => p.lines.some((x) => x.stat === s.key)) ?? available[0];
      const nextSide: Side = preset?.get("side") === "under" ? "under" : "over";
      setPlayer(p);
      setSide(nextSide);
      if (first) applyStat(p, first.key, nextSide);
      if (preset?.get("line")) setLineText(preset.get("line")!.slice(0, 8));
      if (preset?.get("odds")) setPriceText(preset.get("odds")!.slice(0, 8));
      setStatus("idle");
      recordUse("prop-checker");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setStatus("error");
    }
  }

  // A shared link reopens the same player, line and price.
  useEffect(() => {
    void Promise.resolve().then(() => {
      const params = new URLSearchParams(window.location.search);
      const l = params.get("league");
      if (!isPropLeague(l)) return;
      setLeague(l);
      const p = params.get("player");
      if (p && /^\d{1,10}$/.test(p)) void open(l, p, params);
    });
    // Runs once on load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let live = true;
    getJson<{ games: SlateGame[] }>(`/api/props/slate?league=${league}`)
      .then((d) => live && setSlate({ league, games: d.games }))
      .catch(() => live && setSlate({ league, games: [] }));
    return () => {
      live = false;
    };
  }, [league]);

  const q = query.trim().toLowerCase();
  const games = useMemo(() => (slate?.league === league ? slate.games : []), [slate, league]);
  const local: Found[] = useMemo(
    () =>
      q.length < 2
        ? []
        : games
            .flatMap((g) => g.players.map((p) => ({ id: p.id, name: p.name, detail: `${p.team}, ${formatEt(g.start)}` })))
            // Players with two games coming up are listed once, with the nearer game.
            .filter((p, i, all) => p.name.toLowerCase().includes(q) && all.findIndex((x) => x.id === p.id) === i)
            .slice(0, 8),
    [games, q],
  );

  useEffect(() => {
    if (q.length < 3 || local.length > 0) return;
    const t = setTimeout(() => {
      getJson<{ players: { id: string; name: string }[] }>(`/api/props/search?league=${league}&q=${encodeURIComponent(q)}`)
        .then((d) => setRemote({ q: `${league}:${q}`, players: d.players }))
        .catch(() => setRemote({ q: `${league}:${q}`, players: [] }));
    }, 350);
    return () => clearTimeout(t);
  }, [q, league, local.length]);

  const remoteReady = remote.q === `${league}:${q}`;
  const found: Found[] = local.length > 0 ? local : remoteReady ? remote.players.map((p) => ({ ...p, detail: "No game coming up" })) : [];

  const line = lineText.trim() === "" ? NaN : Number(lineText);
  const price = tryParseOdds(priceText, "american");
  const rows = (player?.games ?? []).filter((g) => g.values[stat] !== undefined);
  const values = rows.map((g) => g.values[stat]);
  const def = STATS[league].find((s) => s.key === stat);
  const posted = player?.lines.find((l) => l.stat === stat);
  const ready = player && def && Number.isFinite(line) && values.length > 0;
  const season = ready ? hitRate(values, line, side) : null;
  const range = season ? plausibleRange(season.hits, season.games - season.pushes) : null;
  const need = price ? 1 / price.decimal : null;

  let fair: number | null = null;
  if (posted?.over && posted.under && posted.line === line) {
    const over = tryParseOdds(String(posted.over), "american");
    const under = tryParseOdds(String(posted.under), "american");
    if (over && under) {
      const a = 1 / over.decimal;
      const b = 1 / under.decimal;
      fair = (side === "over" ? a : b) / (a + b);
    }
  }

  const chart = rows.slice(0, 15).reverse();
  const top = Math.max(line || 0, ...chart.map((g) => g.values[stat]), 1) * 1.08;

  return (
    <div className="flex flex-col gap-6">
      <Segmented
        label="League"
        value={league}
        onChange={(l) => {
          setLeague(l);
          setPlayer(null);
          setQuery("");
          setStatus("idle");
        }}
        options={PROP_LEAGUES.map((l) => ({ value: l.slug, label: l.label }))}
      />

      <div className="relative">
        <label htmlFor={`${id}-q`} className="text-[15px] font-medium text-ink-dim">
          Find a player
        </label>
        <input
          id={`${id}-q`}
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a name"
          className={`${fieldClass} mt-1.5`}
        />
        {q.length >= 2 && (
          <ul className="absolute inset-x-0 top-full z-10 mt-1 max-h-80 overflow-y-auto rounded-lg bg-surface p-1.5 shadow-[0_18px_48px_rgba(15,18,22,0.18)]">
            {found.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => open(league, p.id)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-[16px] hover:bg-field">
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-[14px] text-ink-dim">{p.detail}</span>
                </button>
              </li>
            ))}
            {found.length === 0 && (
              <li className="px-3 py-2.5 text-[15px] text-ink-dim">{q.length < 3 || !remoteReady ? "Searching…" : "No player found. Check the spelling and the league."}</li>
            )}
          </ul>
        )}
      </div>

      {status === "loading" && <p className="text-[17px]" role="status">Loading game log…</p>}
      {status === "error" && <p className="text-[17px] text-negative" role="alert">{error}</p>}

      {!player && status === "idle" && (
        <p className="text-[16px] text-ink-dim">
          {slate?.league !== league
            ? "Loading upcoming games…"
            : games.length > 0
              ? `Next up: ${games.slice(0, 3).map((g) => `${g.away} at ${g.home}`).join("; ")}${games.length > 3 ? `, and ${games.length - 3} more` : ""}.`
              : "No games posted in the next few days. You can still look up any player."}
        </p>
      )}

      {player && status !== "loading" && (
        <>
          <div>
            <h2 className="font-display text-4xl leading-none font-extrabold tracking-tight uppercase">{player.name}</h2>
            <p className="mt-2 text-[16px]">
              {player.team}
              {player.next ? `. Next: ${player.next.away} at ${player.next.home}, ${formatEt(player.next.start)}` : ". No game in the next few days"}
            </p>
          </div>

          {!def ? (
            <p className="text-[17px]">No games played yet this season, so there&apos;s nothing to check.</p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-[15px] font-medium text-ink-dim">
                  Stat
                  <select value={stat} onChange={(e) => applyStat(player, e.target.value, side)} className={fieldClass}>
                    {STATS[league]
                      .filter((s) => player.games.some((g) => g.values[s.key] !== undefined))
                      .map((s) => (
                        <option key={s.key} value={s.key}>
                          {s.label}
                          {player.lines.some((l) => l.stat === s.key) ? " (line posted)" : ""}
                        </option>
                      ))}
                  </select>
                </label>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[15px] font-medium text-ink-dim">Side</span>
                  <Segmented
                    label="Side"
                    value={side}
                    onChange={(s) => {
                      setSide(s);
                      const p = posted && posted.line === line ? (s === "over" ? posted.over : posted.under) : null;
                      if (p) setPriceText(formatAmerican(p));
                    }}
                    options={[
                      { value: "over", label: "Over" },
                      { value: "under", label: "Under" },
                    ]}
                  />
                </div>
                <label className="flex flex-col gap-1.5 text-[15px] font-medium text-ink-dim">
                  Line
                  <input inputMode="decimal" autoComplete="off" value={lineText} onChange={(e) => setLineText(e.target.value)} className={fieldClass} />
                </label>
                <label className="flex flex-col gap-1.5 text-[15px] font-medium text-ink-dim">
                  Your price
                  <input autoComplete="off" value={priceText} onChange={(e) => setPriceText(e.target.value)} aria-invalid={!price} className={fieldClass} />
                </label>
              </div>

              <p className="text-[15px] text-ink-dim">
                {posted
                  ? `DraftKings line: ${posted.line}${posted.over && posted.under ? ` (over ${formatAmerican(posted.over)}, under ${formatAmerican(posted.under)})` : ", price not published. Enter the one you see."}`
                  : "No DraftKings line posted for this stat. Enter the line and price you see."}
              </p>

              {ready && season && (
                <div className="flex flex-col gap-6" aria-live="polite">
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      ["Last 5", 5],
                      ["Last 10", 10],
                      ["Season", values.length],
                    ].map(([label, n]) => {
                      const r = hitRate(values.slice(0, n as number), line, side);
                      return (
                        <div key={label} className="rounded-lg bg-field p-4">
                          <p className="font-display text-4xl leading-none font-bold tabular-nums">{r.rate === null ? "n/a" : pct(r.rate)}</p>
                          <p className="mt-1.5 text-[14px] text-ink-dim">
                            {label}: {r.hits} of {r.games}
                            {r.pushes > 0 ? `, ${r.pushes} pushed` : ""}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="bg-ink p-5 text-[17px] leading-relaxed text-ground">
                    {need !== null ? (
                      <p>
                        At {formatAmerican(price!.american)} you need to win <strong className="text-accent-on-ink">{(need * 100).toFixed(1)}%</strong> of the time to break even.{" "}
                        {season.rate !== null && range && (
                          <>
                            {player.name} went {side} {line} in {pct(season.rate)} of games this season. With {season.games - season.pushes} games to go on, the true rate could
                            reasonably be anywhere from {pct(range[0])} to {pct(range[1])}
                            {need < range[0]
                              ? ", which is above what you need. Check for a role or injury change before trusting it: the sportsbook sees this log too."
                              : need > range[1]
                                ? ", which is below what you need."
                                : ", so the log alone doesn't settle it."}
                          </>
                        )}
                      </p>
                    ) : (
                      <p>Enter American odds like -110 or +120 to see the win rate you need.</p>
                    )}
                    {fair !== null && (
                      <p className="mt-2">With its margin removed, DraftKings&apos; own price puts this at {(fair * 100).toFixed(1)}%.</p>
                    )}
                  </div>

                  <figure>
                    <figcaption className="text-[16px] font-semibold">
                      {def.label}, last {chart.length} games
                    </figcaption>
                    <div className="relative mt-3 flex h-48 items-end gap-1 bg-field px-2">
                      {chart.map((g) => {
                        const v = g.values[stat];
                        const hit = side === "over" ? v > line : v < line;
                        return (
                          <div key={g.date} className="relative flex h-full flex-1 flex-col items-center justify-end" title={`${shortDate(g.date)} ${g.home ? "vs" : "at"} ${g.opponent}: ${v}`}>
                            <span className={`w-full ${v === line ? "bg-ink-dim" : hit ? "bg-positive" : "bg-negative"}`} style={{ height: `${Math.max(1.5, (Math.max(0, v) / top) * 100)}%` }} />
                          </div>
                        );
                      })}
                      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-ink" style={{ bottom: `${(Math.max(0, line) / top) * 100}%` }} />
                    </div>
                    <div className="mt-1 flex gap-1 px-2 text-center text-[14px] font-semibold tabular-nums">
                      {chart.map((g) => (
                        <span key={g.date} className="flex-1">
                          {g.values[stat]}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-[14px] text-ink-dim">
                      Oldest to newest, dashed line at {line}. Green games cleared your side, red ones didn&apos;t{season.pushes > 0 ? ", grey ones pushed" : ""}. Average {(values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)}, median {median(values)}.
                    </p>
                  </figure>

                  <details>
                    <summary className="cursor-pointer text-[16px] font-semibold">Every game this season</summary>
                    <table className="mt-3 w-full text-left text-[15px] tabular-nums">
                      <thead className="text-[14px] text-ink-dim">
                        <tr>
                          <th className="px-3 py-1.5 font-medium">Date</th>
                          <th className="px-3 py-1.5 font-medium">Opponent</th>
                          <th className="px-3 py-1.5 text-right font-medium">{def.label}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((g) => (
                          <tr key={g.date} className="even:bg-field">
                            <td className="px-3 py-1.5">{shortDate(g.date)}</td>
                            <td className="px-3 py-1.5">
                              {g.home ? "vs" : "at"} {g.opponent}
                            </td>
                            <td className="px-3 py-1.5 text-right font-semibold">{g.values[stat]}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>

                  <ShareButton params={{ league, player: player.id, stat, line: lineText, side, odds: priceText }} />
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
