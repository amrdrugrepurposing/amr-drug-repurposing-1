import { NextResponse } from "next/server";

import { getLabRecords } from "@/lib/queries/investigate";

/**
 * One medicine's laboratory records, with their ChEMBL sources.
 *
 * No page calls this since the dossier's laboratory section was removed
 * (Task 003F). It is kept, with its test, as the public read path to the
 * records behind the counts the dossier still shows.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ moleculeId: string }> },
) {
  const { moleculeId } = await params;
  try {
    const records = await getLabRecords(decodeURIComponent(moleculeId));
    return NextResponse.json(records, {
      // Records change only when the research pipeline republishes.
      headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    console.error("lab records lookup failed", error);
    return NextResponse.json({ error: "records unavailable" }, { status: 503 });
  }
}
