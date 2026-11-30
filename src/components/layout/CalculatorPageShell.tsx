import { ReactNode, Suspense } from "react";
import Link from "next/link";
import { AffiliateSlot } from "./AffiliateSlot";
import { RelatedCalculators } from "./RelatedCalculators";
import { SITE_URL } from "@/lib/seo";
import { GUIDES } from "@/lib/guides";
import Image from "next/image";
import { PHOTO_LIST } from "@/lib/photos";
import { BreadcrumbSchema, FaqItem, FaqSchema, WebApplicationSchema } from "./Schema";

/** Reserves roughly a calculator's height so the Suspense fallback doesn't shift layout (CLS). */
function CalculatorSkeleton() {
  return <div className="h-[420px] animate-pulse rounded-xl bg-field" />;
}

export interface CalculatorPageShellProps {
  h1: string;
  slug: string;
  category: string;
  schemaDescription: string;
  calculator: ReactNode;
  explainer: ReactNode;
  faq: FaqItem[];
}

/**
 * Shared layout for every calculator page: the name set large with its long-form title beneath, the
 * calculator on a panel above the fold, worked explainer copy, FAQ (rendered + JSON-LD), and links to
 * related tools and the guides that explain the math.
 */
export function CalculatorPageShell({ h1, slug, category, schemaDescription, calculator, explainer, faq }: CalculatorPageShellProps) {
  const [name, ...rest] = h1.split(" — ");
  const subtitle = rest.join(" — ");
  const guides = GUIDES.filter((g) => g.calculators.includes(slug)).slice(0, 3);
  const photo = PHOTO_LIST[[...slug].reduce((n, c) => n + c.charCodeAt(0), 0) % PHOTO_LIST.length];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pt-8 pb-28 sm:px-8 sm:pt-12 sm:pb-40">
      <WebApplicationSchema name={h1} description={schemaDescription} url={`${SITE_URL}/${slug}`} />
      <FaqSchema items={faq} />
      <BreadcrumbSchema items={[{ name: "Home", url: SITE_URL }, { name: name, url: `${SITE_URL}/${slug}` }]} />

      <nav aria-label="Breadcrumb" className="text-[15px] text-ink-dim">
        <Link href="/" className="hover:text-ink hover:underline">
          Home
        </Link>
        <span aria-hidden="true"> / </span>
        <Link href="/#calculators" className="hover:text-ink hover:underline">
          Calculators
        </Link>
      </nav>

      <h1 className="mt-4 font-display text-[clamp(48px,7.4vw,120px)] leading-[0.86] font-extrabold tracking-[-0.02em] uppercase">
        <span className="mask-line">
          <span>{name}</span>
        </span>
        {subtitle && (
          <span className="after-mask mt-4 block font-sans text-[19px] leading-snug font-medium tracking-normal normal-case sm:text-[22px]">{subtitle}</span>
        )}
      </h1>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="flex flex-col gap-10 lg:col-span-7">
          <div className="bg-field p-2 sm:p-3">
            <div data-ui className="bg-surface p-5 sm:p-7">
              <Suspense fallback={<CalculatorSkeleton />}>{calculator}</Suspense>
            </div>
          </div>

          <AffiliateSlot category={category} />

          <div data-reveal className="flex max-w-[68ch] flex-col gap-4 text-[17px] leading-relaxed">
            {explainer}
          </div>

          <section aria-labelledby="faq-heading" className="flex max-w-[68ch] flex-col gap-7 pt-8">
            <h2 id="faq-heading" className="font-display text-[clamp(36px,4vw,56px)] leading-none font-extrabold tracking-tight uppercase">
              Questions
            </h2>
            {faq.map((item) => (
              <div key={item.question}>
                <h3 className="text-[19px] leading-snug font-semibold">{item.question}</h3>
                <p className="mt-2 text-[17px] leading-relaxed">{item.answer}</p>
              </div>
            ))}
          </section>
        </div>

        <aside className="lg:col-span-4 lg:col-start-9">
          <div className="flex flex-col gap-12 lg:sticky lg:top-24">
            <RelatedCalculators exclude={slug} />
            {guides.length > 0 && (
              <nav aria-label="Guides on this topic">
                <h2 className="font-display text-[28px] leading-none font-bold tracking-tight uppercase">The math, explained</h2>
                <ul className="mt-4 flex flex-col gap-3">
                  {guides.map((g) => (
                    <li key={g.slug}>
                      <Link href={`/guides/${g.slug}`} className="text-[17px] leading-snug font-semibold text-accent underline-offset-4 hover:underline">
                        {g.title} →
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <figure className="hidden lg:block">
              <div className="relative aspect-[4/3] overflow-hidden bg-field">
                <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 33vw, 1px" className="scale-[1.12] object-cover" />
              </div>
              <figcaption className="mt-2 text-[14px] text-ink-dim">{photo.title}</figcaption>
            </figure>
          </div>
        </aside>
      </div>
    </div>
  );
}
