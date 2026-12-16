import { NextResponse, type NextRequest } from "next/server";

import { dockingOpsEnabled } from "@/lib/dockingOps";

/**
 * Docking operations are local-only: 404 wherever AMR_DOCKING_OPS is not set
 * (see lib/dockingOps). This is deliberate gating, not a missing route.
 *
 * A page request is rewritten to a path no route matches, so a reader sees the
 * site's own not-found page (still HTTP 404) instead of a bare text response.
 * The API keeps a plain 404: nothing reads it but a script.
 */
export function proxy(request: NextRequest) {
  if (dockingOpsEnabled()) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.rewrite(new URL("/_docking-not-public", request.url), { headers: { "Cache-Control": "no-store" } });
}

export const config = {
  matcher: ["/docking", "/docking/:path*", "/api/docking/:path*"],
};
