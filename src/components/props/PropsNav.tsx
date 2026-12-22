import Link from "next/link";

const LINKS = [
  ["/props/nba", "NBA sheet"],
  ["/props/nhl", "NHL sheet"],
  ["/props/nfl", "NFL sheet"],
  ["/props/nfl-defense-vs-position", "NFL defenses"],
  ["/props/record", "Our record"],
  ["/prop-checker", "Prop checker"],
];

/** Links between the prop pages. */
export function PropsNav({ current }: { current: string }) {
  return (
    <nav aria-label="Prop pages" className="flex flex-wrap gap-x-6 gap-y-1 text-[16px]">
      {LINKS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={href === current ? "page" : undefined} className={`py-1.5 font-semibold underline-offset-4 hover:underline ${href === current ? "text-ink underline" : "text-accent"}`}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
