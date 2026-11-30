import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { pageMetadata } from "@/lib/seo";
import { PageHead } from "@/components/layout/PageHead";
import { DailyChallenge } from "@/components/daily/DailyChallenge";
import { PHOTOS } from "@/lib/photos";

export const metadata: Metadata = pageMetadata({
  title: "The Daily Line: A Daily Sports Betting Math Puzzle",
  description: "Five new odds questions every day, the same for everyone. Keep your streak, share your score, and learn the math behind every answer. Free, no signup.",
  path: "/daily",
});

export default function DailyPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-12 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <PageHead title="The Daily Line">
        <p>
          Five betting-math questions, new every day at midnight Eastern and the same for everyone. Answer, keep your streak alive, and share
          your score.
        </p>
      </PageHead>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
        <div data-ui className="bg-field p-2 sm:p-3 lg:col-span-7">
          <div className="min-h-[420px] bg-surface p-5 sm:p-8">
            <DailyChallenge />
          </div>
        </div>
        <div className="flex flex-col gap-8 lg:col-span-4 lg:col-start-9">
          <figure>
            <div className="relative aspect-[4/5] overflow-hidden bg-field">
              <Image src={PHOTOS.peckinpaugh.src} alt={PHOTOS.peckinpaugh.alt} fill sizes="(min-width: 1024px) 33vw, 100vw" className="drift scale-[1.12] object-cover" />
            </div>
            <figcaption className="mt-2 text-[14px] text-ink-dim">{PHOTOS.peckinpaugh.title}</figcaption>
          </figure>
          <div className="text-[17px] leading-relaxed">
            <h2 className="font-display text-[28px] leading-none font-bold tracking-tight uppercase">How it works</h2>
            <p className="mt-3">
              Questions cover reading odds, implied probability, parlays, the vig and break-even rates. Your streak and scores are saved in this
              browser only, with no account.
            </p>
            <p className="mt-3">
              Want a longer workout? The{" "}
              <Link href="/quiz" className="font-semibold text-accent underline-offset-4 hover:underline">
                Odds IQ quiz
              </Link>{" "}
              has ten questions and a new mix every time.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
