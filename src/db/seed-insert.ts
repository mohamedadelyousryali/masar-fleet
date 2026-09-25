// Writes the demo data (seed-data.ts) into an open database. Shared by
// `npm run db:reset` and the in-app "Reset demo" button.
import { sql } from "drizzle-orm";
import type { PgDatabase, PgTable } from "drizzle-orm/pg-core";
import * as s from "./schema";
import { buildSeed, SEED_ORDER, SEQUENCE_SQL } from "./seed-data";

const TABLE_FOR: Record<(typeof SEED_ORDER)[number], PgTable> = {
  branches: s.branches,
  users: s.users,
  vehicles: s.vehicles,
  drivers: s.drivers,
  driverAssignments: s.driverAssignments,
  documents: s.documents,
  workshops: s.workshops,
  fuelTransactions: s.fuelTransactions,
  trips: s.trips,
  incidents: s.incidents,
  incidentEvents: s.incidentEvents,
  systemState: s.systemState,
};

// Child tables first, so foreign keys never block a delete.
const DELETE_ORDER: PgTable[] = [
  s.messages,
  s.fuelInvestigations,
  s.issues,
  s.workOrders,
  s.alerts,
  s.incidentEvents,
  s.incidents,
  s.trips,
  s.fuelTransactions,
  s.workshops,
  s.documents,
  s.driverAssignments,
  s.drivers,
  s.vehicles,
  s.users,
  s.systemState,
  s.branches,
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDb = PgDatabase<any, any>;

export async function insertSeed(db: AnyDb, now = new Date()) {
  const data = buildSeed(now);
  for (const key of SEED_ORDER) {
    const rows = data[key] as Record<string, unknown>[];
    for (let i = 0; i < rows.length; i += 200) {
      await db.insert(TABLE_FOR[key]).values(rows.slice(i, i + 200) as never);
    }
  }
  for (const stmt of SEQUENCE_SQL) await db.execute(sql.raw(stmt));
  return SEED_ORDER.map((k) => `${(data[k] as unknown[]).length} ${k}`).join(", ");
}

export async function wipeAll(db: AnyDb) {
  for (const t of DELETE_ORDER) await db.delete(t);
}
