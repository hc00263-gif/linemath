import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { getSportsTool } from "@/lib/sportsTools";
import { getRecentItems } from "@/lib/news/store";
import { isStoreConfigured } from "@/lib/news/store";
import { NewsFeed } from "@/components/news/NewsFeed";
import { PushSubscribeButton } from "@/components/news/PushSubscribeButton";

export const dynamic = "force-dynamic";

const meta = getSportsTool("news")!;

export const metadata: Metadata = pageMetadata({ title: meta.title, description: meta.description, path: `/${meta.slug}` });

export default async function NewsPage() {
  const configured = isStoreConfigured();
  const items = configured ? await getRecentItems(200) : [];

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40 [&>*]:max-w-[1040px]">
      <div className="flex flex-col gap-2">
        <h1 className="max-w-[18ch] font-display text-[clamp(44px,6.2vw,100px)] leading-[0.88] font-extrabold tracking-[-0.02em] uppercase">{meta.title}</h1>
        <p className="text-sm text-ink-dim">{meta.description}</p>
        <div>
          <PushSubscribeButton />
        </div>
      </div>

      {!configured ? (
        <p className="rounded-lg bg-surface p-4 text-sm text-ink-dim">
          News monitoring isn&apos;t configured yet — set the Upstash Redis environment variables to enable this
          page.
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-lg bg-surface p-4 text-sm text-ink-dim">
          No stories ingested yet. The feed updates automatically every few minutes.
        </p>
      ) : (
        <NewsFeed items={items} />
      )}
    </div>
  );
}
