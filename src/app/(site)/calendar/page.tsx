import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { getSportsProvider, TEAM_SPORTS, usingMockGames } from "@/lib/sports";
import { getUpcomingTennisMajors } from "@/lib/sports/tennisMajors";
import { CalendarView } from "@/components/sports/CalendarView";
import { DemoDataBanner } from "@/components/sports/DemoDataBanner";
import { getSportsTool } from "@/lib/sportsTools";

export const revalidate = 3600;

const meta = getSportsTool("calendar")!;

export const metadata: Metadata = pageMetadata({ title: meta.title, description: meta.description, path: `/${meta.slug}`, noindex: true });

export default async function CalendarPage() {
  const provider = getSportsProvider();
  const gamesBySport = await Promise.all(TEAM_SPORTS.map((sport) => provider.getUpcomingGames(sport)));
  const games = gamesBySport.flat();
  const tennisMajors = getUpcomingTennisMajors();

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40 [&>*]:max-w-[1040px]">
      <h1 className="max-w-[18ch] font-display text-[clamp(44px,6.2vw,100px)] leading-[0.88] font-extrabold tracking-[-0.02em] uppercase">{meta.title}</h1>
      <DemoDataBanner show={usingMockGames()} />
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-fill" />}>
        <CalendarView games={games} tennisMajors={tennisMajors} />
      </Suspense>
    </div>
  );
}
