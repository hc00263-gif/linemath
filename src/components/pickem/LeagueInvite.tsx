"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { INVITE_KEY } from "./LeaguesPanel";

const TOKEN_KEY = "linemath:pickem:token";

/** On a league page: join it (or save the invite until you pick a nickname) and share the link. */
export function LeagueInvite({ code, name }: { code: string; name: string }) {
  const [state, setState] = useState<"loading" | "no-player" | "member" | "can-join">("loading");
  const [message, setMessage] = useState<string | null>(null);
  const [shared, setShared] = useState<string | null>(null);

  useEffect(() => {
    let token: string | null = null;
    try {
      token = localStorage.getItem(TOKEN_KEY);
    } catch {}
    if (!token) {
      try {
        localStorage.setItem(INVITE_KEY, code);
      } catch {}
      void Promise.resolve().then(() => setState("no-player"));
      return;
    }
    void fetch("/api/pickem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "me", token }) })
      .then((r) => r.json())
      .then((d: { leagues?: { code: string }[] }) => setState(d.leagues?.some((l) => l.code === code) ? "member" : "can-join"))
      .catch(() => setState("can-join"));
  }, [code]);

  async function join() {
    let token: string | null = null;
    try {
      token = localStorage.getItem(TOKEN_KEY);
    } catch {}
    if (!token) return;
    const res = await fetch("/api/pickem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "league-join", token, code }) });
    const data = await res.json();
    if (!res.ok) return setMessage(data.error ?? "Couldn't join.");
    setState("member");
    setMessage(`You're in. Reload to see yourself in the standings.`);
  }

  async function share() {
    const url = `${window.location.origin}/pickem/league/${code}`;
    const text = `Join my LineMath pick'em league "${name}". Free, just pick a nickname.`;
    try {
      if (window.matchMedia?.("(pointer: coarse)").matches && typeof navigator.share === "function") {
        await navigator.share({ text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShared("Invite link copied.");
      }
    } catch {
      setShared(`Share this link: ${url}`);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        {state === "can-join" && (
          <button type="button" onClick={join} className="press min-h-12 rounded-full bg-accent px-6 text-[16px] font-semibold text-accent-ink hover:bg-ink hover:text-ground">
            Join this league
          </button>
        )}
        {state === "no-player" && (
          <Link href="/pickem#join" className="press inline-flex min-h-12 items-center rounded-full bg-accent px-6 text-[16px] font-semibold text-accent-ink hover:bg-ink hover:text-ground">
            Pick a nickname to join
          </Link>
        )}
        <button type="button" onClick={share} className="press min-h-12 rounded-full bg-field px-6 text-[16px] font-semibold hover:bg-ink hover:text-ground">
          Invite friends
        </button>
      </div>
      {state === "no-player" && <p className="text-[15px] text-ink-dim">We&apos;ll add you to this league as soon as you pick a nickname.</p>}
      {(message || shared) && (
        <p role="status" className="text-[16px]">
          {message ?? shared}
        </p>
      )}
    </div>
  );
}
