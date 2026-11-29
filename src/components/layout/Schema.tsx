/** JSON for a <script type="application/ld+json">, with "<" escaped so feed-supplied text (team names,
 * headlines) can never close the script tag early. */
export function serializeJsonLd(json: unknown): string {
  return JSON.stringify(json).replace(/</g, "\\u003c");
}

export interface FaqItem {
  question: string;
  answer: string;
}

/** WebApplication structured data so search engines know this page is a free tool. */
export function WebApplicationSchema({
  name,
  description,
  url,
}: {
  name: string;
  description: string;
  url: string;
}) {
  const json = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    description,
    url,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(json) }} />;
}

/** FAQPage structured data, built from the same FAQ items rendered on the page. */
export function FaqSchema({ items }: { items: FaqItem[] }) {
  const json = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(json) }} />;
}

/** BreadcrumbList structured data (Home > Page). */
export function BreadcrumbSchema({ items }: { items: { name: string; url: string }[] }) {
  const json = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: item.url })),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(json) }} />;
}

/** SportsEvent structured data for a single game page. */
export function SportsEventSchema({
  name,
  startDate,
  home,
  away,
  sport,
  url,
}: {
  name: string;
  startDate: string;
  home: string;
  away: string;
  sport: string;
  url: string;
}) {
  const json = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name,
    startDate,
    sport,
    url,
    eventStatus: "https://schema.org/EventScheduled",
    homeTeam: { "@type": "SportsTeam", name: home },
    awayTeam: { "@type": "SportsTeam", name: away },
    competitor: [
      { "@type": "SportsTeam", name: away },
      { "@type": "SportsTeam", name: home },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(json) }} />;
}
