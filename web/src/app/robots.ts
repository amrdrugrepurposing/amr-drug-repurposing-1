import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/**
 * Every page on this site is rendered on request, so each crawler hit is a
 * function invocation and a round of database reads. Crawlers may index the
 * pages themselves, but not the API, the CSV exports, or the filter and sort
 * variants (every query string is another uncached render of the same page).
 * The four pathogen views are the exception: each is a page of its own that
 * happens to be named by a query, and the longest matching rule wins.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/investigate?pathogen="],
        disallow: ["/api/", "/docking", "/*?", "/investigate?pathogen=*&"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
