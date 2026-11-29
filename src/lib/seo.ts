import type { Metadata } from "next";

export const SITE_URL = "https://www.linemath.com";

/** The share-card URL for a page path ("/" maps to the home card). */
export function ogImagePath(path: string): string {
  const clean = path.split("/").filter(Boolean).join("/");
  return `/og/${clean || "home"}`;
}

interface PageMetadataInput {
  title: string;
  description: string;
  /** Path starting with "/", e.g. "/parlay-calculator". */
  path: string;
  /** Keep the page out of search results (demo data, thin or unbounded detail pages). */
  noindex?: boolean;
}

/**
 * Per-page metadata with canonical URL and matching Open Graph / Twitter fields. Next shallow-
 * merges `openGraph` from the root layout, so a page that sets none inherits the HOMEPAGE's
 * title and URL — every page must set its own, including its share image.
 */
export function pageMetadata({ title, description, path, noindex }: PageMetadataInput): Metadata {
  const images = [{ url: ogImagePath(path), width: 1200, height: 630, alt: title }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", title, description, url: `${SITE_URL}${path}`, siteName: "LineMath", images },
    twitter: { card: "summary_large_image", title, description, images },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}
