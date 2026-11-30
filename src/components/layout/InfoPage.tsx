import { ReactNode } from "react";
import Image from "next/image";
import { PHOTO_LIST } from "@/lib/photos";

/** One archival photograph per page, picked by title, for pages that have no sidebar of their own. */
function DefaultAside({ title }: { title: string }) {
  const photo = PHOTO_LIST[[...title].reduce((n, c) => n + c.charCodeAt(0), 0) % PHOTO_LIST.length];
  return (
    <figure className="hidden lg:sticky lg:top-24 lg:block">
      <div className="relative aspect-[4/5] overflow-hidden bg-field">
        <Image src={photo.src} alt={photo.alt} fill sizes="33vw" className="drift scale-[1.12] object-cover" />
      </div>
      <figcaption className="mt-2 text-[14px] text-ink-dim">{photo.title}</figcaption>
    </figure>
  );
}

/** Long-form page layout for About, policy and guide content: a large title, a lead, and one reading column. */
export function InfoPage({
  title,
  intro,
  children,
  aside,
  figure,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
  aside?: ReactNode;
  figure?: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <h1 className="max-w-[18ch] font-display text-[clamp(44px,6.2vw,104px)] leading-[0.88] font-extrabold tracking-[-0.02em] uppercase">
        {title}
      </h1>
      {intro && <p className="mt-6 max-w-[52ch] text-[20px] leading-snug font-medium sm:text-[22px]">{intro}</p>}
      {figure}
      <div className="mt-12 grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="flex max-w-[68ch] flex-col gap-4 text-[17px] leading-relaxed lg:col-span-7">{children}</div>
        <aside className="lg:col-span-4 lg:col-start-9">{aside ?? <DefaultAside title={title} />}</aside>
      </div>
    </div>
  );
}
