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
};

export default nextConfig;
