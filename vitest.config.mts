import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests: pure modules under src/, run in Node. The "@/…" alias matches
// tsconfig.json. Server-only modules (session, db) are mocked in the tests
// that need them.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
