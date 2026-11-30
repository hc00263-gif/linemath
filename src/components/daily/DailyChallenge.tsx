"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  DAILY_LENGTH,
  dailyNumber,
  dailyQuestions,
  dailyRating,
  dailyStats,
  shareCode,
  shareGrid,
  type DailyHistory,
} from "@/lib/daily";

const STORE_KEY = "linemath:daily:v1";

function readHistory(): DailyHistory {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? (JSON.parse(raw) as DailyHistory) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveHistory(h: DailyHistory) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(h));
  } catch {
    // Private mode or blocked storage: the game still works, it just won't remember the streak.
  }
}

/** Time left until midnight US Eastern, "5h 12m". */
function untilNext(now: Date): string {
  const et = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
  const next = new Date(et);
  next.setHours(24, 0, 0, 0);
  const mins = Math.max(0, Math.round((next.getTime() - et.getTime()) / 60000));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

/** Five questions a day, the same for everyone; streaks and results stay in this browser. */
export function DailyChallenge() {
  const [today, setToday] = useState<number | null>(null);
  const [history, setHistory] = useState<DailyHistory>({});
  const [index, setIndex] = useState(0);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [shareState, setShareState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    // Read the clock and this browser's saved results after mount, so server and client render the same.
    void Promise.resolve().then(() => {
      setToday(dailyNumber(new Date()));
      setHistory(readHistory());
    });
  }, []);

  const questions = useMemo(() => (today !== null ? dailyQuestions(today) : []), [today]);

  if (today === null) return <div className="h-[420px] rounded-lg bg-field" />;

  const finished = history[today];
  const stats = dailyStats(history, today);

  if (finished) {
    const score = finished.marks.filter(Boolean).length;
    const code = shareCode(today, finished.marks);
    async function share() {
      const text = `LineMath Daily #${today} ${score}/${DAILY_LENGTH}\n${shareGrid(finished.marks)}${stats.current > 1 ? `\nStreak: ${stats.current} days` : ""}`;
      const url = `${window.location.origin}/daily/s/${code}`;
      try {
        if (window.matchMedia?.("(pointer: coarse)").matches && typeof navigator.share === "function") {
          await navigator.share({ text, url });
        } else {
          await navigator.clipboard.writeText(`${text}\n${url}`);
          setShareState("copied");
        }
      } catch {
        setShareState("failed");
      }
    }
    const max = Math.max(1, ...stats.distribution);
    return (
      <section aria-live="polite" className="flex flex-col gap-7">
        <div>
          <p className="text-[15px] text-ink-dim">Daily #{today} done</p>
          <p className="mt-1 font-display text-6xl leading-none font-extrabold tracking-tight uppercase">
            {score}/{DAILY_LENGTH} <span className="text-accent">{dailyRating(score)}</span>
          </p>
          <p className="mt-3 flex gap-1.5" aria-label={`${score} of ${DAILY_LENGTH} correct`}>
            {finished.marks.map((m, i) => (
              <span key={i} className={`h-9 w-9 rounded-md ${m ? "bg-positive" : "bg-ink"}`} />
            ))}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={share} className="press min-h-12 rounded-full bg-accent px-6 text-[16px] font-semibold text-accent-ink hover:bg-ink hover:text-ground">
            Share your result
          </button>
          {shareState === "copied" && <span className="text-[15px]">Copied. Paste it anywhere.</span>}
          {shareState === "failed" && <span className="text-[15px] text-negative">Couldn&apos;t share. Try again.</span>}
        </div>

        <dl className="grid grid-cols-3 gap-4">
          {[
            ["Played", stats.played],
            ["Current streak", stats.current],
            ["Best streak", stats.best],
          ].map(([label, value]) => (
            <div key={label as string} className="rounded-lg bg-field p-4">
              <dd className="font-display text-4xl font-bold">{value}</dd>
              <dt className="text-[15px] text-ink-dim">{label}</dt>
            </div>
          ))}
        </dl>

        <div>
          <h3 className="text-[17px] font-semibold">Your scores</h3>
          <ul className="mt-3 flex flex-col gap-1.5">
            {stats.distribution.map((count, s) => (
              <li key={s} className="flex items-center gap-3 text-[15px] tabular-nums">
                <span className="w-4 text-right">{s}</span>
                <span className={`h-6 rounded ${s === score ? "bg-accent" : "bg-ink/80"}`} style={{ width: `${Math.max(6, (count / max) * 100)}%` }} />
                <span>{count}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[17px]">
          Next puzzle in <strong>{untilNext(new Date())}</strong>. Want more now? Try the{" "}
          <Link href="/quiz" className="font-semibold text-accent underline-offset-4 hover:underline">
            ten-question Odds IQ quiz
          </Link>
          .
        </p>
      </section>
    );
  }

  const q = questions[index];
  if (!q) return <div className="h-[420px] rounded-lg bg-field" />;
  function answer(i: number) {
    if (picked !== null || !q) return;
    setPicked(i);
    setMarks((m) => [...m, i === q.answer]);
  }
  function next() {
    if (index + 1 >= questions.length) {
      const h = { ...history, [today as number]: { marks } };
      saveHistory(h);
      setHistory(h);
      return;
    }
    setIndex((x) => x + 1);
    setPicked(null);
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-[15px] text-ink-dim">
          Daily #{today} · question {index + 1} of {DAILY_LENGTH}
        </p>
        <p className="flex gap-1" aria-hidden="true">
          {Array.from({ length: DAILY_LENGTH }, (_, i) => (
            <span key={i} className={`h-2.5 w-6 rounded-full ${i < marks.length ? (marks[i] ? "bg-positive" : "bg-ink") : "bg-field"}`} />
          ))}
        </p>
      </div>
      <h2 className="text-[24px] leading-snug font-semibold sm:text-[28px]">{q.prompt}</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {q.options.map((opt, i) => {
          const state = picked === null ? "idle" : i === q.answer ? "right" : i === picked ? "wrong" : "idle";
          return (
            <button
              key={opt}
              type="button"
              onClick={() => answer(i)}
              disabled={picked !== null}
              className={`min-h-14 rounded-lg px-4 py-3 text-left text-[17px] font-medium tabular-nums transition-colors ${
                state === "right" ? "bg-positive text-white" : state === "wrong" ? "bg-negative text-white" : "bg-field hover:bg-accent-soft disabled:opacity-60"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div aria-live="polite" className="flex flex-col gap-4">
          <p className="text-[17px] leading-relaxed">
            <strong>{picked === q.answer ? "Right." : "Not quite."}</strong> {q.explanation}{" "}
            <Link href={q.learnHref} className="text-accent underline-offset-4 hover:underline">
              Learn more
            </Link>
          </p>
          <button type="button" onClick={next} className="press min-h-12 self-start rounded-full bg-ink px-6 text-[16px] font-semibold text-ground hover:bg-accent hover:text-accent-ink">
            {index + 1 >= questions.length ? "See your result" : "Next question"}
          </button>
        </div>
      )}
    </section>
  );
}
