import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listVehicles } from "@/db/queries/fleet";
import { getWaslOutages } from "@/db/queries/compliance";
import { fuelImportContext } from "@/db/queries/ops";
import { checkTransaction, GPS_WINDOW_MIN, vatOf } from "@/domain/fuel/anomaly";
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
    // Only a ping within GPS_WINDOW_MIN of the fill counts; a silent tracker
    // leaves the location unchecked rather than passed.
    const fresh = Math.abs(at.lastUpdate - p.at.getTime()) <= GPS_WINDOW_MIN * 60_000;
    const tx: s.FuelTransaction = {
      id: newId("f"),
      ...p,
      vatSar: p.vatSar ?? vatOf(p.amountSar),
      driverId: trip?.driverId ?? v.driver?.id ?? null,
      vehicleLat: fresh ? at.lat : null,
      vehicleLng: fresh ? at.lng : null,
      source: "card",
      hasReceipt: false,
    };
    // Two people importing the same file at once: the unique ref keeps one.
    const saved = await db.insert(s.fuelTransactions).values(tx).onConflictDoNothing().returning({ id: s.fuelTransactions.id });
    if (saved.length) added.push(tx);
  }

  let flagged = 0;
  for (const tx of added) {
    const v = vehicles.find((x) => x.id === tx.vehicleId)!;
    const history = await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.vehicleId, tx.vehicleId));
    const flags = checkTransaction(tx, history, v, limits);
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

export type DriverFill = {
  liters: number;
  amountSar: number;
  odometerKm: number;
  fuelType: s.FuelType;
  station: string;
  hasReceipt: boolean;
  phoneLat: number | null;
  phoneLng: number | null;
};

// Fuel Flow 3 (docs/ux/fuel.md): a fill paid in cash or on a card the
// company can't export. The driver logs it with a receipt photo; the phone's
// position stands for the station, the tracker's for the truck, and the same
// rules run as on an import.
export async function logDriverFill(driverId: string, f: DriverFill, now = new Date()) {
  const [assignment] = await db.select().from(s.driverAssignments).where(and(eq(s.driverAssignments.driverId, driverId), isNull(s.driverAssignments.endedAt)));
  const vehicles = await listVehicles();
  const v = vehicles.find((x) => x.id === assignment?.vehicleId && x.driver?.id === driverId);
  if (!v) return { ok: false as const, code: "no_vehicle" as const };
  const ok = (x: number, max: number) => Number.isFinite(x) && x > 0 && x <= max;
  if (!ok(f.liters, 2000) || !ok(f.amountSar, 20_000) || !ok(f.odometerKm, 5_000_000)) return { ok: false as const, code: "bad_number" as const };

  const [outages, thresholds] = await Promise.all([getWaslOutages(), getThresholds()]);
  const at = liveState(
    { id: v.id, branchId: v.branchId, status: v.status, odometerKm: v.odometerKm, hasDriver: true, silentSince: outages[v.id] ?? null },
    now.getTime()
  );
  const fresh = Math.abs(at.lastUpdate - now.getTime()) <= GPS_WINDOW_MIN * 60_000;
  const phone = f.phoneLat != null && f.phoneLng != null;
  const station = f.station.trim().slice(0, 80);
  const tx: s.FuelTransaction = {
    id: newId("f"),
    vehicleId: v.id,
    driverId,
    at: now,
    liters: f.liters,
    amountSar: f.amountSar,
    vatSar: vatOf(f.amountSar),
    stationNameAr: station || "محطة",
    stationNameEn: station || "Station",
    // No phone position: the station sits where the tracker is, and the
    // location stays unchecked rather than passed.
    stationLat: phone ? f.phoneLat! : at.lat,
    stationLng: phone ? f.phoneLng! : at.lng,
    vehicleLat: phone && fresh ? at.lat : null,
    vehicleLng: phone && fresh ? at.lng : null,
    odometerKm: Math.round(f.odometerKm),
    source: "driver_log",
    cardRef: null,
    fuelType: f.fuelType,
    hasReceipt: f.hasReceipt,
  };
  await db.insert(s.fuelTransactions).values(tx);
  const history = await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.vehicleId, v.id));
  const flags = checkTransaction(tx, history, v, { consumptionTolerance: thresholds.fuelOverPct / 100, locationToleranceM: thresholds.fuelDistanceM });
  if (flags.length) await raiseAlert({ type: "fuel_anomaly", vehicleId: v.id, at: now, data: { transactionId: tx.id, flags } });
  return { ok: true as const };
}
