import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";
import { PHOTO_LIST } from "@/lib/photos";

const FOOTER_LINKS: [string, string][] = [
  ["/about", "About and methodology"],
  ["/guides", "Guides"],
  ["/quiz", "Odds quiz"],
  ["/pickem", "Pick'em"],
  ["/daily", "The Daily Line"],
  ["/odds", "Odds explained"],
  ["/embed", "Embed a calculator"],
  ["/responsible-gambling", "Responsible gambling"],
  ["/advertising-disclosure", "Advertising disclosure"],
  ["/terms", "Terms"],
  ["/privacy", "Privacy"],
];

export function RGFooter() {
  const email = CONTACT_EMAIL ?? "contact@linemath.com";
  const [user, domain] = email.split("@");
  return (
    <footer className="bg-ink text-ground">
      <div className="mx-auto flex min-h-[70svh] w-full max-w-[1440px] flex-col justify-between gap-16 px-4 pt-10 pb-8 sm:px-8">
        <div className="grid grid-cols-1 gap-8 text-[15px] leading-relaxed lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="font-display text-[28px] leading-none font-extrabold tracking-tight uppercase">
              Line<span className="text-accent-on-ink">Math</span>
            </Link>
            <p className="mt-4 max-w-[40ch]">Free, exact betting math for American odds. Informational and educational only, not financial or betting advice.</p>
          </div>
          <div className="lg:col-span-5">
            <p>
              <strong className="font-semibold">21+. Gambling problem?</strong> Call{" "}
              <a href="tel:1-800-426-2537" className="underline underline-offset-2">
                1-800-GAMBLER
              </a>{" "}
              or visit the{" "}
              <a href="https://www.ncpgambling.org/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                National Council on Problem Gambling
              </a>
              . Payouts can differ from what your sportsbook settles, so always check with your book. LineMath may earn a commission from sportsbook
              offers linked on this site.
            </p>
          </div>
          <div className="lg:col-span-3 lg:text-right">
            <a href="#top" className="underline underline-offset-2">
              Back to top
            </a>
          </div>
        </div>

        <div>
          <p className="mb-3 text-[15px]">Questions, corrections or a calculator you want built:</p>
          <a
            href={`mailto:${email}`}
            className="block font-display text-[12vw] leading-[0.9] font-extrabold tracking-tight break-words uppercase hover:text-accent-on-ink sm:text-[clamp(56px,8.4vw,132px)]"
          >
            <span className="block sm:inline">{user}</span>
            <span className="block sm:inline">@{domain}</span>
          </a>
        </div>

        <div className="flex flex-col gap-5 text-[14px] leading-relaxed">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-1">
            {FOOTER_LINKS.map(([href, label]) => (
              <Link key={href} href={href} className="py-1 underline-offset-2 hover:underline">
                {label}
              </Link>
            ))}
          </nav>
          <p className="max-w-[120ch] text-ground/80">
            Photographs:{" "}
            {PHOTO_LIST.map((p, i) => (
              <span key={p.src}>
                <a href={p.sourceUrl} className="underline underline-offset-2" rel="noopener noreferrer" target="_blank">
                  {p.title}
                </a>{" "}
                by {p.creator},{" "}
                <a href={p.licenceUrl} className="underline underline-offset-2" rel="noopener noreferrer" target="_blank">
                  {p.licence}
                </a>
                , via {p.via}
                {i < PHOTO_LIST.length - 1 ? "; " : "."}
              </span>
            ))}
          </p>
          <p className="flex flex-wrap justify-between gap-2">
            <span>© {new Date().getFullYear()} LineMath</span>
            <span>
              Website by{" "}
              <a href="https://cineartful.com" className="underline underline-offset-2">
                CineArtful
              </a>
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
