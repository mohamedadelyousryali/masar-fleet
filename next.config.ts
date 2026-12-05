import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite ships its own WebAssembly build of Postgres; load it from
  // node_modules at runtime instead of bundling it.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  // Preview deploys migrate their PGlite database on start (see db/client.ts),
  // so the SQL migration files have to ship with the functions.
  outputFileTracingIncludes: {
    "/*": ["./src/db/migrations/**/*"],
  },
  // Dispatch and Trips merged into Shipments (docs/ux/shipments.md). Old
  // links and bookmarks still land on the right view.
  async redirects() {
    return [
      { source: "/:lang(ar|en)/dispatch", destination: "/:lang/shipments?f=needs", permanent: false },
      { source: "/:lang(ar|en)/trips", destination: "/:lang/shipments?f=all", permanent: false },
      // The design system's Storybook ships with the site (built into public/storybook).
      { source: "/storybook", destination: "/storybook/index.html", permanent: false },
    ];
  },
};

export default nextConfig;
