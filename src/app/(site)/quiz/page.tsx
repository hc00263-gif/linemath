import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/layout/PageHead";
import Image from "next/image";
import { PHOTOS } from "@/lib/photos";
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
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-12 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <PageHead title="How sharp is your betting math?">
        <p>
          Ten questions on reading odds, implied probability, parlays, vig and break-even rates. Every quiz is different and every answer
          comes with the math behind it.
        </p>
      </PageHead>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
        <div data-ui className="bg-field p-2 sm:p-3 lg:col-span-7">
          <div className="bg-surface p-5 sm:p-7">
            <OddsQuiz />
          </div>
        </div>
        <figure className="lg:col-span-4 lg:col-start-9">
          <div className="relative aspect-[4/5] overflow-hidden bg-field">
            <Image src={PHOTOS.coleman.src} alt={PHOTOS.coleman.alt} fill sizes="(min-width: 1024px) 33vw, 100vw" className="drift scale-[1.12] object-cover" />
          </div>
          <figcaption className="mt-2 text-[14px] text-ink-dim">{PHOTOS.coleman.title}</figcaption>
        </figure>
      </div>
      <p className="max-w-3xl text-[15px] text-ink-dim">
        Just for learning: no prizes, no signup. 21+. Need help? Call 1-800-GAMBLER or see{" "}
        <Link href="/responsible-gambling" className="underline underline-offset-2">
          responsible gambling
        </Link>
        .
      </p>
    </div>
  );
}
