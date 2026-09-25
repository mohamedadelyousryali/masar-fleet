import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite ships its own WebAssembly build of Postgres; load it from
  // node_modules at runtime instead of bundling it.
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
};

export default nextConfig;
