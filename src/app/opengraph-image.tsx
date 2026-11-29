import { OG_SIZE, renderOgCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "LineMath — free sports betting calculators";

/** Default share card for the home page and any route without its own (see /og for per-page cards). */
export default function Image() {
  return renderOgCard({
    kicker: "Free betting tools",
    title: "Sports betting calculators",
    subtitle: "Odds converter, parlay, hedge, no-vig, EV, Kelly and more. Plus the best price on every game.",
  });
}
