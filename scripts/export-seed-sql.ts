// Prints the demo data as plain SQL INSERT statements, split into files of
// ~400 rows: `npx tsx scripts/export-seed-sql.ts <outDir>`.
// Used to load Supabase through its connector when there's no direct
// database connection string yet. `npm run db:reset` is the normal path.
import { mkdirSync, writeFileSync } from "node:fs";
import { getTableColumns, getTableName } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import * as s from "../src/db/schema";
import { buildSeed, SEED_ORDER, SEQUENCE_SQL } from "../src/db/seed-data";
import { buildHistory, HISTORY_ORDER } from "../src/db/seed-history";

const TABLE: Record<(typeof SEED_ORDER)[number], PgTable> = {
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

function literal(v: unknown, jsonColumn: boolean): string {
  if (v === null || v === undefined) return "null";
  if (jsonColumn) return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  if (v instanceof Date) return `'${v.toISOString()}'`;
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  return `'${String(v).replace(/'/g, "''")}'`;
}

const outDir = process.argv[2] ?? "./.data/seed-sql";
mkdirSync(outDir, { recursive: true });
const now = new Date();
const data = buildSeed(now);
const history = buildHistory(data, now);
const statements: string[] = [];

// Base seed, then P6's twelve weeks of history (seed-history.ts).
const HISTORY_TABLE: Record<(typeof HISTORY_ORDER)[number], PgTable> = {
  fuelTransactions: s.fuelTransactions,
  workOrders: s.workOrders,
  trips: s.trips,
  incidents: s.incidents,
  incidentEvents: s.incidentEvents,
};
const batches: [PgTable, Record<string, unknown>[]][] = [
  ...SEED_ORDER.map((k) => [TABLE[k], data[k] as Record<string, unknown>[]] as [PgTable, Record<string, unknown>[]]),
  ...HISTORY_ORDER.map((k) => [HISTORY_TABLE[k], history[k] as Record<string, unknown>[]] as [PgTable, Record<string, unknown>[]]),
];

for (const [table, rows] of batches) {
  const cols = getTableColumns(table);
  for (let i = 0; i < rows.length; i += 50) {
    const chunk = rows.slice(i, i + 50);
    const props = Object.keys(cols).filter((p) => chunk.some((r) => r[p] !== undefined));
    const names = props.map((p) => `"${cols[p].name}"`).join(", ");
    const values = chunk
      .map((r) => `(${props.map((p) => literal(r[p], cols[p].dataType === "json")).join(", ")})`)
      .join(",\n");
    statements.push(`insert into "${getTableName(table)}" (${names}) values\n${values};`);
  }
}
statements.push(...SEQUENCE_SQL.map((x) => `${x};`));

// Group statements into files small enough for one request each.
let file = 1;
let buf: string[] = [];
let size = 0;
for (const st of statements) {
  if (size + st.length > 28_000 && buf.length) {
    writeFileSync(`${outDir}/${String(file++).padStart(2, "0")}.sql`, buf.join("\n\n"));
    buf = [];
    size = 0;
  }
  buf.push(st);
  size += st.length;
}
writeFileSync(`${outDir}/${String(file).padStart(2, "0")}.sql`, buf.join("\n\n"));
console.log(`Wrote ${file} files to ${outDir}`);
