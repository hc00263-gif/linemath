import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCalculator } from "@/lib/calculators";
import { isResultCardTool, resultCard } from "@/lib/shareCards";
import { RedirectToCalculator } from "./RedirectToCalculator";

export const dynamic = "force-dynamic";

/** Only these inputs are carried through a shared link; anything else in the URL is dropped. */
const KEYS = ["legs", "push", "stake", "odds", "fmt"];

type Props = { params: Promise<{ tool: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function load({ params, searchParams }: Props) {
  const { tool } = await params;
  if (!isResultCardTool(tool)) return null;
  const raw = await searchParams;
  const query = new URLSearchParams();
  for (const key of KEYS) {
    const value = raw[key];
    if (typeof value === "string" && value.length <= 200) query.set(key, value);
  }
  const card = resultCard(tool, query);
  const calc = getCalculator(tool);
  return calc ? { tool, query: query.toString(), card, calc } : null;
}

/**
 * A shared calculator result. Social apps read the Open Graph tags and show the result card; people
 * are sent straight on to the calculator with the same inputs filled in.
 */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const data = await load(props);
  if (!data) return { robots: { index: false } };
  const title = data.card ? `${data.card.title}: ${data.card.stat} — ${data.calc.shortTitle}` : data.calc.title;
  const description = data.card?.subtitle ?? data.calc.description;
  const image = data.card ? `/og/result/${data.tool}?${data.query}` : `/og/${data.tool}`;
  return {
    title,
    description,
    robots: { index: false, follow: true },
    alternates: { canonical: `/${data.tool}` },
    openGraph: { type: "website", title, description, url: `/${data.tool}?${data.query}`, siteName: "LineMath", images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function SharedResult(props: Props) {
  const data = await load(props);
  if (!data) notFound();
  const href = `/${data.tool}${data.query ? `?${data.query}` : ""}`;
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-16 text-center">
      <RedirectToCalculator href={href} />
      <p className="font-mono text-xs tracking-wide text-ink-dim uppercase">Shared result</p>
      {data.card && (
        <p className="font-display text-4xl font-bold uppercase">
          {data.card.title}: <span className="text-accent">{data.card.stat}</span>
        </p>
      )}
      <Link href={href} className="mx-auto rounded-lg bg-accent px-4 py-2 font-semibold text-accent-ink">
        Open in the {data.calc.shortTitle}
      </Link>
    </div>
  );
}
