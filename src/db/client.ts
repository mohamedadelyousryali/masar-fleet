import "server-only";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "./schema";

// PGlite = real Postgres compiled to WebAssembly, stored in a local folder.
// Free, no install, no account. For the live deploy we point Drizzle at a
// hosted Postgres instead, and nothing else in the app changes.
export const DB_PATH = process.env.PGLITE_PATH ?? "./.data/pglite";

// Keep one instance across hot reloads in dev (two instances on the same
// folder would fight over the lock).
const globalForDb = globalThis as unknown as { pglite?: PGlite };
const client = globalForDb.pglite ?? new PGlite(DB_PATH);
if (process.env.NODE_ENV !== "production") globalForDb.pglite = client;

export const db = drizzle(client, { schema });
