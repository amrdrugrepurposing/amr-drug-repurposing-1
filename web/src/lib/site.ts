/** The site's public address, for canonical links, the sitemap and share cards. */
export const SITE_URL = "https://amr-drug-repurposing.yaploft.tech";

/** Structured data as a script body. `<` is escaped so no value can close the tag. */
export function jsonLd(data: Record<string, unknown>): string {
  return JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c");
}
