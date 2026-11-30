import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { GUIDES } from "@/lib/guides";
import { PHOTOS } from "@/lib/photos";
import { serializeJsonLd } from "@/components/layout/Schema";

export const metadata: Metadata = pageMetadata({
  title: "Sports Betting Math Guides",
  description: "Plain-English guides to American odds, vig, parlays, CLV, expected value and the math behind every LineMath calculator.",
  path: "/guides",
});

export default function GuidesPage() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Sports Betting Math Guides",
    url: `${SITE_URL}/guides`,
    hasPart: GUIDES.map((g) => ({ "@type": "Article", headline: g.title, url: `${SITE_URL}/guides/${g.slug}` })),
  };
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pt-10 pb-28 sm:px-8 sm:pt-14 sm:pb-40">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(ld) }} />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <h1 className="font-display text-[clamp(52px,8vw,128px)] leading-[0.86] font-extrabold tracking-[-0.02em] uppercase">
            <span className="mask-line">
              <span>Betting math</span>
            </span>
            <span className="mask-line">
              <span>guides</span>
            </span>
          </h1>
          <p className="after-mask mt-6 max-w-[44ch] text-[20px] leading-snug font-medium sm:text-[22px]">
            The ideas behind every calculator, in plain English, with the formula and a worked example you can check.
          </p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden bg-field lg:col-span-5">
          <Image src={PHOTOS.wynn.src} alt={PHOTOS.wynn.alt} fill priority sizes="(min-width: 1024px) 40vw, 100vw" className="drift object-cover" />
        </div>
      </div>

      <ol className="mt-20 grid grid-cols-1 gap-x-8 gap-y-14 sm:mt-28 md:grid-cols-2">
        {GUIDES.map((guide) => (
          <li key={guide.slug} data-reveal>
            <h2 className="font-display text-[clamp(28px,2.8vw,42px)] leading-[0.95] font-bold tracking-tight uppercase">
              <Link href={`/guides/${guide.slug}`} className="hover:text-accent">
                {guide.title}
              </Link>
            </h2>
            <p className="mt-3 max-w-[48ch] text-[17px] leading-relaxed">{guide.description}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
