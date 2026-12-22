import type { MetadataRoute } from "next";

import { getLibraryField } from "@/lib/queries/repurposing";
import { SITE_URL } from "@/lib/site";
import { PATHOGEN_KEYS } from "@/lib/types";

// The list of dossiers is the library as it is now, not as it was at build time.
export const dynamic = "force-dynamic";

/** The pages, the four pathogen views and one dossier per approved medicine. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const medicines = await getLibraryField();
  return [
    ...["", "/dashboard", "/methodology", "/credits"].map((path) => ({ url: `${SITE_URL}${path || "/"}` })),
    ...PATHOGEN_KEYS.map((key) => ({ url: `${SITE_URL}/investigate?pathogen=${key}` })),
    ...medicines.map(([id]) => ({ url: `${SITE_URL}/investigate/${encodeURIComponent(id)}` })),
  ];
}
