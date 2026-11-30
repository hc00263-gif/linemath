import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { PlayerSearch } from "@/components/sports/PlayerSearch";
import { getSportsTool } from "@/lib/sportsTools";

const meta = getSportsTool("players")!;

export const metadata: Metadata = pageMetadata({ title: meta.title, description: meta.description, path: `/${meta.slug}` });

export default function PlayersPage() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40 [&>*]:max-w-[1040px]">
      <h1 className="max-w-[18ch] font-display text-[clamp(44px,6.2vw,100px)] leading-[0.88] font-extrabold tracking-[-0.02em] uppercase">{meta.title}</h1>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-fill" />}>
        <PlayerSearch />
      </Suspense>
    </div>
  );
}
