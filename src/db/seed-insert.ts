// Writes the demo data (seed-data.ts) into an open database. Shared by
// `npm run db:reset` and the in-app "Reset demo" button.
import { sql } from "drizzle-orm";
import type { PgDatabase, PgTable } from "drizzle-orm/pg-core";
import * as s from "./schema";
import { buildSeed, SEED_ORDER, SEQUENCE_SQL } from "./seed-data";
import { buildHistory, HISTORY_ORDER } from "./seed-history";
import { buildRenewals } from "./seed-renewals";

const TABLE_FOR: Record<(typeof SEED_ORDER)[number], PgTable> = {
  branches: s.branches,
  users: s.users,
  vehicles: s.vehicles,
  drivers: s.drivers,
  driverAssignments: s.driverAssignments,
  documents: s.documents,
  workshops: s.workshops,
  workOrders: s.workOrders,
  fuelTransactions: s.fuelTransactions,
  trips: s.trips,
  shipmentEvents: s.shipmentEvents,
  invites: s.invites,
  incidents: s.incidents,
  alerts: s.alerts,
  incidentEvents: s.incidentEvents,
  messages: s.messages,
  systemState: s.systemState,
};

// P6: twelve weeks of history on top (seed-history.ts).
const HISTORY_TABLE: Record<(typeof HISTORY_ORDER)[number], PgTable> = {
  fuelTransactions: s.fuelTransactions,
  workOrders: s.workOrders,
  trips: s.trips,
  incidents: s.incidents,
  incidentEvents: s.incidentEvents,
};

// Child tables first, so foreign keys never block a delete.
const DELETE_ORDER: PgTable[] = [
  s.savedReports,
  s.importPending,
  s.notifications,
  s.safetyChecks,
  s.messages,
  s.fuelInvestigations,
  s.issues,
  s.workOrders,
  s.alerts,
  s.incidentEvents,
  s.incidents,
  s.shipmentEvents,
  s.trips,
  s.fuelTransactions,
  s.workshops,
  s.documents,
  s.driverAssignments,
  s.driverPinResets,
  s.drivers,
  s.vehicles,
  s.passwordResets,
  s.invites,
  s.auditLog,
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
  const history = buildHistory(data, now);
  for (const key of HISTORY_ORDER) {
    const rows = history[key] as Record<string, unknown>[];
    for (let i = 0; i < rows.length; i += 200) {
      await db.insert(HISTORY_TABLE[key]).values(rows.slice(i, i + 200) as never);
    }
  }
  const { files, renewals } = buildRenewals(data.documents as s.Document[], now);
  for (let i = 0; i < files.length; i += 100) await db.insert(s.documentFiles).values(files.slice(i, i + 100));
  for (let i = 0; i < renewals.length; i += 200) await db.insert(s.documentRenewals).values(renewals.slice(i, i + 200));
  for (const stmt of SEQUENCE_SQL) await db.execute(sql.raw(stmt));
  return [
    ...SEED_ORDER.map((k) => `${(data[k] as unknown[]).length} ${k}`),
    `${renewals.length} document renewals`,
    `history: ${HISTORY_ORDER.map((k) => `${history[k].length} ${k}`).join(", ")}`,
  ].join(", ");
}

export async function wipeAll(db: AnyDb) {
  for (const t of DELETE_ORDER) await db.delete(t);
}
