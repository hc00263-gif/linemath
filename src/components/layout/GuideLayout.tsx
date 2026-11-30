import { ReactNode } from "react";
import Link from "next/link";
import { GUIDES, GuideMeta } from "@/lib/guides";
import { getCalculator } from "@/lib/calculators";
import { SITE_URL } from "@/lib/seo";
import { serializeJsonLd, BreadcrumbSchema } from "./Schema";
import { InfoPage } from "./InfoPage";
import Image from "next/image";
import { PHOTOS, PHOTO_LIST, type Photo } from "@/lib/photos";

/** The lead photograph for each guide; others rotate through the set. */
const GUIDE_PHOTOS: Record<string, Photo> = {
  "how-to-read-american-odds": PHOTOS.coleman,
  "what-is-vig": PHOTOS.mgm,
  "how-parlays-are-priced": PHOTOS.wynn,
  "what-is-closing-line-value": PHOTOS.peckinpaugh,
  "what-is-expected-value": PHOTOS.georgetown,
};

/** When the guides were last reviewed against the calculators (shown on the page and in the schema). */
const GUIDES_REVIEWED = "2026-11-29";

/** Guide page chrome: Article JSON-LD, calculator CTAs, and links to the other guides. */
export function GuideLayout({ guide, children }: { guide: GuideMeta; children: ReactNode }) {
  const url = `${SITE_URL}/guides/${guide.slug}`;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.description,
    mainEntityOfPage: url,
    dateModified: GUIDES_REVIEWED,
    author: { "@id": `${SITE_URL}/#organization` },
    publisher: { "@id": `${SITE_URL}/#organization` },
    image: [`${SITE_URL}/og/guides/${guide.slug}`],
  };
  const calcs = guide.calculators.map((s) => getCalculator(s)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const others = GUIDES.filter((g) => g.slug !== guide.slug);
  const index = GUIDES.findIndex((g) => g.slug === guide.slug);
  const photo = GUIDE_PHOTOS[guide.slug] ?? PHOTO_LIST[index % PHOTO_LIST.length];
  const reviewed = new Date(`${GUIDES_REVIEWED}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <InfoPage
      title={guide.title}
      intro={guide.description}
      figure={
        <figure className="mt-10">
          <div className="relative aspect-[21/9] w-full overflow-hidden bg-field">
            <Image src={photo.src} alt={photo.alt} fill priority sizes="100vw" className="drift scale-[1.1] object-cover" />
          </div>
          <figcaption className="mt-2 text-[14px] text-ink-dim">{photo.title}</figcaption>
        </figure>
      }
      aside={
        <div className="flex flex-col gap-12 lg:sticky lg:top-24">
          <div className="bg-accent p-6 text-accent-ink">
            <h2 className="font-display text-[30px] leading-none font-extrabold tracking-tight uppercase">Try the numbers</h2>
            <ul className="mt-4 flex flex-col gap-2">
              {calcs.map((c) => (
                <li key={c.slug}>
                  <Link href={`/${c.slug}`} className="text-[18px] font-semibold underline-offset-4 hover:underline">
                    {c.shortTitle} →
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <nav aria-label="More guides">
            <h2 className="font-display text-[28px] leading-none font-bold tracking-tight uppercase">More guides</h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {others.map((g) => (
                <li key={g.slug}>
                  <Link href={`/guides/${g.slug}`} className="text-[16px] leading-snug hover:text-accent hover:underline">
                    {g.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      }
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(ld) }} />
      <BreadcrumbSchema
        items={[
          { name: "Home", url: SITE_URL },
          { name: "Guides", url: `${SITE_URL}/guides` },
          { name: guide.title, url },
        ]}
      />
      <p className="text-[15px] text-ink-dim">
        <Link href="/guides" className="hover:text-ink hover:underline">
          All guides
        </Link>{" "}
        · Reviewed {reviewed}
      </p>
      {children}
    </InfoPage>
  );
}
