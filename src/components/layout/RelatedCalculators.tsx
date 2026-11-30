import Link from "next/link";
import { CALCULATORS, getCalculator } from "@/lib/calculators";

export function RelatedCalculators({ exclude, max = 5 }: { exclude: string; max?: number }) {
  const curated = (getCalculator(exclude)?.related ?? [])
    .map((slug) => getCalculator(slug))
    .filter((calc): calc is NonNullable<typeof calc> => Boolean(calc));
  const fallback = CALCULATORS.filter((calc) => calc.slug !== exclude);
  const others = (curated.length > 0 ? curated : fallback).slice(0, max);

  return (
    <nav aria-label="Related calculators">
      <h2 className="font-display text-[28px] leading-none font-bold tracking-tight uppercase">Use it with</h2>
      <ul className="mt-3 flex flex-col">
        {others.map((calc) => (
          <li key={calc.slug}>
            <Link
              href={`/${calc.slug}`}
              className="group flex items-baseline justify-between gap-4 py-1.5 font-display text-[clamp(24px,2.2vw,32px)] leading-tight font-semibold tracking-tight uppercase hover:text-accent"
            >
              {calc.shortTitle}
              <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
