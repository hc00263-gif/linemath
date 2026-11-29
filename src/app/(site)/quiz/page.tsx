import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { OddsQuiz } from "@/components/quiz/OddsQuiz";

export const metadata: Metadata = pageMetadata({
  title: "Odds IQ Quiz — Test Your Sports Betting Math",
  description:
    "Ten quick questions on American odds, implied probability, parlays, vig and break-even rates. Free, no signup, and a new quiz every time you play.",
  path: "/quiz",
});

export default function QuizPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-wide text-ink-dim uppercase">Odds IQ</p>
        <h1 className="font-display text-4xl leading-none font-bold tracking-tight uppercase">How sharp is your betting math?</h1>
        <p className="max-w-[60ch] text-ink-dim">
          Ten questions on reading odds, implied probability, parlays, vig and break-even rates. Every quiz is different and every answer
          comes with the math behind it.
        </p>
      </div>
      <OddsQuiz />
      <p className="text-xs text-ink-dim">
        Just for learning: no prizes, no signup. 21+. Need help? Call 1-800-GAMBLER or see{" "}
        <Link href="/responsible-gambling" className="underline underline-offset-2">
          responsible gambling
        </Link>
        .
      </p>
    </div>
  );
}
