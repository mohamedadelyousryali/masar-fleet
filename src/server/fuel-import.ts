import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listVehicles } from "@/db/queries/fleet";
import { getWaslOutages } from "@/db/queries/compliance";
import { fuelImportContext } from "@/db/queries/ops";
import { checkTransaction } from "@/domain/fuel/anomaly";
import { checkFuelRows, type FuelRowValues } from "@/domain/fuel/import";
import { liveState } from "@/simulator/engine";
import { newId, raiseAlert } from "./incidents";
import { getThresholds } from "./settings";

export type FuelImportRow = { rowNumber: number; values: FuelRowValues };

// Fuel Flow 1 (docs/ux/fuel.md): the rows are checked again here, the ready
// ones saved, already-imported ones skipped. Then the three rules run on
// each new fill-up and a flagged one raises a Fuel anomaly alert (Low, Ops).
export async function importFuel(rows: FuelImportRow[], now = new Date()) {
  const checked = checkFuelRows(rows.map((r) => r.values), await fuelImportContext(now));
  const ready = checked.flatMap((r) => (r.parsed ? [r.parsed] : []));
  const [vehicles, outages, thresholds] = await Promise.all([listVehicles(), getWaslOutages(), getThresholds()]);
  const limits = { consumptionTolerance: thresholds.fuelOverPct / 100, locationToleranceM: thresholds.fuelDistanceM };

  const added: s.FuelTransaction[] = [];
  for (const p of ready) {
    const v = vehicles.find((x) => x.id === p.vehicleId)!;
    // Where the tracker put the truck at that minute, and who was driving:
    // the trip on the road then, else the assigned driver.
    const at = liveState(
      { id: v.id, branchId: v.branchId, status: v.status, odometerKm: v.odometerKm, hasDriver: !!v.driver, silentSince: outages[v.id] ?? null },
      p.at.getTime()
    );
    const trip = (await db.select().from(s.trips).where(eq(s.trips.vehicleId, v.id))).find(
      (r) => r.startedAt && r.startedAt <= p.at && (!r.deliveredAt || r.deliveredAt >= p.at)
    );
    const tx: s.FuelTransaction = {
      id: newId("f"),
      ...p,
      driverId: trip?.driverId ?? v.driver?.id ?? null,
      vehicleLat: at.lat,
      vehicleLng: at.lng,
      source: "card",
    };
    // Two people importing the same file at once: the unique ref keeps one.
    const saved = await db.insert(s.fuelTransactions).values(tx).onConflictDoNothing().returning({ id: s.fuelTransactions.id });
    if (saved.length) added.push(tx);
  }

  let flagged = 0;
  for (const tx of added) {
    const v = vehicles.find((x) => x.id === tx.vehicleId)!;
    const history = await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.vehicleId, tx.vehicleId));
    const flags = checkTransaction(tx, history, v.tankLiters, v.type, limits);
    if (flags.length) {
      flagged++;
      await raiseAlert({ type: "fuel_anomaly", vehicleId: tx.vehicleId, at: now, data: { transactionId: tx.id, flags } });
    }
  }

  return {
    imported: added.length,
    skipped: checked.filter((r) => r.duplicate).length + (ready.length - added.length),
    failed: checked.filter((r) => !r.parsed && !r.duplicate).length,
    flagged,
  };
}
