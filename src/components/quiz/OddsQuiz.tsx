"use client";

import Link from "next/link";
import { useState } from "react";
import { buildQuiz, quizRating, QUIZ_LENGTH, type QuizQuestion } from "@/lib/quiz";

function newSeed(): number {
  return Math.floor(Math.random() * 2_000_000_000) + 1;
}

/** Ten quick questions on odds math, one at a time, with the explanation after each answer. */
export function OddsQuiz() {
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [shareState, setShareState] = useState<"idle" | "copied" | "failed">("idle");

  function start() {
    setQuiz(buildQuiz(newSeed()));
    setIndex(0);
    setPicked(null);
    setScore(0);
    setShareState("idle");
  }

  if (!quiz) {
    return (
      <button type="button" onClick={start} className="self-start rounded-lg bg-accent px-5 py-3 text-base font-semibold text-accent-ink">
        Start the quiz
      </button>
    );
  }

  const done = index >= quiz.length;

  async function share() {
    const text = `I scored ${score}/${QUIZ_LENGTH} (${quizRating(score)}) on the LineMath Odds IQ quiz. Can you beat it?`;
    const url = `${window.location.origin}/quiz`;
    try {
      if (window.matchMedia?.("(pointer: coarse)").matches && typeof navigator.share === "function") {
        await navigator.share({ text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareState("copied");
      }
    } catch {
      setShareState("failed");
    }
  }

  if (done) {
    return (
      <section aria-live="polite" className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-6">
        <p className="font-mono text-xs tracking-wide text-ink-dim uppercase">Your Odds IQ</p>
        <p className="font-display text-5xl font-bold">
          {score}/{QUIZ_LENGTH} <span className="text-accent">{quizRating(score)}</span>
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={share} className="rounded-lg bg-accent px-4 py-2 font-semibold text-accent-ink">
            {shareState === "copied" ? "Copied ✓" : shareState === "failed" ? "Couldn't share" : "Share your score"}
          </button>
          <button type="button" onClick={start} className="rounded-lg border border-line px-4 py-2 font-medium">
            Try a new quiz
          </button>
        </div>
        <p className="text-sm text-ink-dim">
          Brush up with the <Link className="text-accent hover:underline" href="/guides">betting math guides</Link>, or put it to work on the{" "}
          <Link className="text-accent hover:underline" href="/best-odds">odds board</Link>.
        </p>
      </section>
    );
  }

  const q = quiz[index];
  const answered = picked != null;

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between font-mono text-xs text-ink-dim">
        <span>
          Question {index + 1} of {quiz.length}
        </span>
        <span>Score {score}</span>
      </div>
      <h2 className="text-lg font-semibold">{q.prompt}</h2>
      <ul className="grid gap-2">
        {q.options.map((option, i) => {
          const isAnswer = i === q.answer;
          const state = !answered ? "" : isAnswer ? "border-positive bg-positive-soft" : i === picked ? "border-negative bg-negative-soft" : "opacity-60";
          return (
            <li key={option}>
              <button
                type="button"
                disabled={answered}
                onClick={() => {
                  setPicked(i);
                  if (isAnswer) setScore((s) => s + 1);
                }}
                className={`w-full rounded-lg border border-line px-4 py-3 text-left font-medium transition-colors enabled:hover:border-accent/60 ${state}`}
              >
                {option}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <div aria-live="polite" className="flex flex-col gap-3">
          <p className="text-sm leading-relaxed">
            <strong className={picked === q.answer ? "text-positive" : "text-negative"}>{picked === q.answer ? "Correct." : "Not quite."}</strong>{" "}
            {q.explanation}{" "}
            <Link href={q.learnHref} className="text-accent hover:underline">
              Learn more
            </Link>
          </p>
          <button
            type="button"
            onClick={() => {
              setIndex((n) => n + 1);
              setPicked(null);
            }}
            className="self-start rounded-lg bg-accent px-4 py-2 font-semibold text-accent-ink"
          >
            {index + 1 === quiz.length ? "See my score" : "Next question"}
          </button>
        </div>
      )}
    </section>
  );
}
