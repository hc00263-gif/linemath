import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DAILY_LENGTH, dailyRating, parseShareCode } from "@/lib/daily";
import { PageHead } from "@/components/layout/PageHead";

/** A shared Daily Line result. The link preview shows the score card; the page sends people to today's puzzle. */
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const shared = parseShareCode((await params).code);
  if (!shared) return { title: "Not found", robots: { index: false } };
  const score = shared.marks.filter(Boolean).length;
  const title = `${score}/${DAILY_LENGTH} on The Daily Line #${shared.n}`;
  const image = `/og/daily/${shared.n}-${shared.marks.map((m) => (m ? 1 : 0)).join("")}`;
  return {
    title,
    description: "Five betting-math questions a day. Can you beat this score?",
    robots: { index: false, follow: true },
    alternates: { canonical: "/daily" },
    openGraph: { title, description: "Can you beat it? Five odds questions a day on LineMath.", images: [image] },
    twitter: { card: "summary_large_image", title, images: [image] },
  };
}

export default async function SharedDaily({ params }: { params: Promise<{ code: string }> }) {
  const shared = parseShareCode((await params).code);
  if (!shared) notFound();
  const score = shared.marks.filter(Boolean).length;
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <PageHead title={`${score}/${DAILY_LENGTH}: ${dailyRating(score)}`} note={`The Daily Line #${shared.n}`}>
        <p>Someone shared their score. Today&apos;s five questions are waiting. Can you beat it?</p>
      </PageHead>
      <p className="flex gap-1.5" aria-label={`${score} of ${DAILY_LENGTH} correct`}>
        {shared.marks.map((m, i) => (
          <span key={i} className={`h-12 w-12 rounded-md ${m ? "bg-positive" : "bg-ink"}`} />
        ))}
      </p>
      <Link href="/daily" className="press inline-flex min-h-12 items-center self-start rounded-full bg-accent px-7 text-[17px] font-semibold text-accent-ink hover:bg-ink hover:text-ground">
        Play today&apos;s puzzle
      </Link>
    </div>
  );
}
