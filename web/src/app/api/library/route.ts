import { NextResponse } from "next/server";
import { getLibraryField } from "@/lib/queries/repurposing";

export const dynamic = "force-dynamic";

/**
 * The approved-medicine library as the overview draws it: one entry per
 * medicine, [InChIKey, name, status]. The same public facts the dossiers show.
 */
export async function GET() {
  try {
    return NextResponse.json(await getLibraryField(), {
      headers: { "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=3600" },
    });
  } catch (error) {
    console.error("library field failed", error);
    return NextResponse.json({ error: "library unavailable" }, { status: 503 });
  }
}
