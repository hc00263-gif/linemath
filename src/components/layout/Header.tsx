import Link from "next/link";
import { CALCULATORS } from "@/lib/calculators";
import { SPORTS_TOOLS } from "@/lib/sportsTools";

const linkClass =
  "inline-flex min-h-11 shrink-0 items-center px-1.5 text-[14px] sm:px-2.5 sm:text-[15px] font-medium text-ink-dim transition-colors hover:text-ink focus-visible:text-ink";

/** Pure-CSS dropdown: opens on hover and on keyboard/touch focus, so it needs no client JS. */
function NavGroup({ label, items }: { label: string; items: { slug: string; shortTitle: string }[] }) {
  return (
    <div className="group relative">
      <button type="button" aria-haspopup="true" className={`${linkClass} gap-1 group-hover:text-ink group-focus-within:text-ink`}>
        {label}
        <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" className="transition-transform group-hover:rotate-180 group-focus-within:rotate-180">
          <path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>
      <div className="absolute top-full z-30 hidden pt-2 group-focus-within:block group-hover:block sm:right-0 max-sm:fixed max-sm:inset-x-4 max-sm:top-auto">
        <ul className="grid max-h-[70vh] gap-0.5 overflow-y-auto rounded-xl bg-surface p-2 shadow-[0_18px_48px_rgba(15,18,22,0.18)] sm:min-w-[28rem] sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.slug}>
              <Link href={`/${item.slug}`} className="block rounded-lg px-3 py-2.5 text-[15px] text-ink transition-colors hover:bg-field">
                {item.shortTitle}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function Header() {
  return (
    <header className="z-20 bg-ground sm:sticky sm:top-0">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 sm:px-8">
        <Link href="/" className="font-display text-[28px] leading-none font-extrabold tracking-tight uppercase" aria-label="LineMath home">
          Line<span className="text-accent">Math</span>
        </Link>
        <nav aria-label="Site" className="order-3 -mx-1.5 flex w-[calc(100%+12px)] items-center sm:order-none sm:mx-0 sm:w-auto sm:flex-wrap">
          <NavGroup label="Calculators" items={CALCULATORS} />
          <NavGroup label="Odds" items={SPORTS_TOOLS} />
          <Link href="/guides" className={linkClass}>
            Guides
          </Link>
          <Link href="/prop-checker" className={linkClass}>
            Props
          </Link>
          <Link href="/bet-tracker" className={`${linkClass} max-[400px]:hidden`}>
            Tracker
          </Link>
        </nav>
        <Link
          href="/best-odds"
          className="press inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[15px] font-semibold text-ground transition-colors hover:bg-accent hover:text-accent-ink"
        >
          Today&apos;s odds
        </Link>
      </div>
    </header>
  );
}
