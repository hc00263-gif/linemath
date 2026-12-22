import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { CORE_PAGES } from "@/lib/sitePages";

/** Core pages only. No lastModified: stamping "now" on every build teaches crawlers to ignore the field. */
export default function sitemap(): MetadataRoute.Sitemap {
  return CORE_PAGES.map((path) => ({ url: `${SITE_URL}${path}` }));
}
