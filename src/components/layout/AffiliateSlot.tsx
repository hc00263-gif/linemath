import { getOffers } from "@/lib/affiliates";

export interface AffiliateSlotProps {
  category: string;
  max?: number;
}

/**
 * Contextual sportsbook offers, sourced from a config file so offers can be swapped
 * without a code change. FTC requires the disclosure label whenever we earn a commission
 * on the linked offers.
 */
export function AffiliateSlot({ category, max = 2 }: AffiliateSlotProps) {
  const offers = getOffers(category, max);
  if (offers.length === 0) return null;

  return (
    <section aria-label="Sportsbook offers" className="bg-field p-5">
      <p className="mb-4 text-[14px] text-ink-dim">Advertising disclosure: LineMath may earn a commission from the offers below.</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {offers.map((offer) => (
          <a
            key={offer.id}
            href={offer.ctaUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="flex flex-col gap-1 bg-surface p-4 transition-colors hover:bg-ground"
          >
            <span className="font-display text-2xl font-bold tracking-tight uppercase">{offer.sportsbook}</span>
            <span className="text-[15px]">{offer.headline}</span>
            <span className="mt-2 text-[15px] font-semibold text-accent">{offer.ctaLabel} →</span>
          </a>
        ))}
      </div>
    </section>
  );
}
