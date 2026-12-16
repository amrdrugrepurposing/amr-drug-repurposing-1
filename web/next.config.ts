import type { NextConfig } from "next";

/*
  The site used to have fifteen sections. It is now the overview, the dashboard
  and the investigation view. Old links still land somewhere sensible: a
  medicine's old page opens its investigation, and every other retired section
  opens the dashboard, which now holds what was worth keeping from it.
*/
const RETIRED = [
  "/screening",
  "/candidates",
  "/medicines",
  "/case-study",
  "/explorer",
  "/molecular",
  // "/docking" is live again: the batch docking campaign (stage 04).
  "/clinical",
  "/models",
  "/pipeline",
  "/retraining",
  "/roadmap",
  "/runs",
];

const nextConfig: NextConfig = {
  serverExternalPackages: [
    /*
      RDKit ships an Emscripten bundle that loads its own .wasm from disk at
      runtime. Bundling it breaks that lookup, so it stays an external server
      package: it runs in Node, draws the structure SVG, and never reaches the
      browser.
    */
    "@rdkit/rdkit",

    /*
      better-sqlite3 is a native module, and only the local development driver
      ever loads it: production reads Supabase. It is listed here so the bundler
      leaves the `await import("better-sqlite3")` in `lib/db/client.ts` alone
      instead of trying to resolve a compiled `.node` binding at build time.

      This matters on a host that installs dependencies without running their
      install scripts — the binding is never built there, so bundling it fails
      a build that has no intention of using it.
    */
    "better-sqlite3",
  ],

  experimental: {
    /*
      Keep a visited result in the browser's router cache for 30 seconds, so
      going from a condition to a medicine and back does not ask the server
      again. The data changes only when the research pipeline publishes, and a
      fresh request always reads the current data version.
    */
    staleTimes: { dynamic: 30 },
  },

  /*
    Security headers. Every value was checked against what the site actually
    serves: no frames, no third-party scripts, no cross-origin embedding.

    No Content-Security-Policy is set here. Next.js serves inline bootstrap
    scripts and inline style elements, so a useful policy needs the per-request
    nonce that only middleware can mint; a blanket 'unsafe-inline' would be a
    policy in name only. Recorded as outstanding work rather than faked.
  */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // The browser obeys the declared type instead of sniffing another.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Nothing here is meant to be framed, by anyone.
          { key: "X-Frame-Options", value: "DENY" },
          // Referrers stay inside this origin; a dossier URL names a medicine.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // The site asks for none of these, so no frame may ask on its behalf.
          // (interest-cohort was dropped: browsers no longer know it and log an error on every page.)
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // No cross-origin page may open this one in a popup and keep a handle.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          /*
            A same-origin baseline policy (Task 003E). It does real work: no
            plugin objects, no <base> hijack, forms post only here, nothing
            frames the site, and the browser may fetch, load fonts and images
            from this origin alone (data: for the CSS masks, blob: for the CSV
            download). It does NOT stop an injected inline script: script-src
            keeps 'unsafe-inline' because Next.js serves inline bootstrap
            scripts, and only a per-request nonce (every page dynamic, Proxy on
            every request) can remove it. That remains open work, recorded in
            SECURITY_AUDIT_REPORT.md, not claimed as done here.
          */
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              // React's development build uses eval for its error overlays; production does not.
              `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "font-src 'self'",
              "connect-src 'self'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
            ].join("; "),
          },
          // Served over TLS, and asked to stay that way. Set without preload:
          // the owner, not the code, decides to enter the preload list.
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
      {
        // The structure and export endpoints are read by this site alone.
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },

  async redirects() {
    return [
      { source: "/medicines/:moleculeId", destination: "/investigate/:moleculeId", permanent: false },
      // The old story page was merged into the methodology page.
      { source: "/methods", destination: "/methodology", permanent: false },
      ...RETIRED.map((source) => ({ source, destination: "/dashboard", permanent: false })),
    ];
  },
};

export default nextConfig;
