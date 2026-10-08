import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { listVehicles } from "@/db/queries/fleet";
import { getWaslOutages } from "@/db/queries/compliance";
import { fuelImportContext } from "@/db/queries/ops";
import { checkTransaction, GPS_WINDOW_MIN, OFFICIAL_PRICE_SAR, vatOf } from "@/domain/fuel/anomaly";
import { invoiceRef, parseZatcaQr } from "@/domain/fuel/zatca-qr";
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
  // The receipt's QR text; null when it couldn't be read and only the photo goes.
  qr: string | null;
  phoneLat: number | null;
  phoneLng: number | null;
};

// A receipt older than this isn't a fill the driver just made.
export const QR_MAX_AGE_H = 2;
const QR_FUTURE_SLACK_MIN = 10;

// Fuel Flow 5 (docs/ux/fuel.md): a fill paid in cash or on a card the company
// can't export. The driver scans the receipt's QR; the invoice gives the
// station, time, total and VAT, the litres are the total at the pump price,
// the vehicle gives the fuel and odometer. The phone's position stands for
// the station, the tracker's at the receipt time for the truck, and the same
// rules run as on an import.
export async function logDriverFill(driverId: string, f: DriverFill, now = new Date()) {
  const [assignment] = await db.select().from(s.driverAssignments).where(and(eq(s.driverAssignments.driverId, driverId), isNull(s.driverAssignments.endedAt)));
  const vehicles = await listVehicles();
  const v = vehicles.find((x) => x.id === assignment?.vehicleId && x.driver?.id === driverId);
  if (!v) return { ok: false as const, code: "no_vehicle" as const };

  // No readable QR: the photo goes to the office to read.
  if (!f.qr) {
    await raiseAlert({ type: "fuel_anomaly", vehicleId: v.id, at: now, data: { receiptOnly: true, driverId, flags: [] } });
    return { ok: true as const };
  }
  const inv = parseZatcaQr(f.qr);
  if (!inv) return { ok: false as const, code: "bad_qr" as const };
  const ageMin = (now.getTime() - inv.at.getTime()) / 60_000;
  if (ageMin > QR_MAX_AGE_H * 60 || ageMin < -QR_FUTURE_SLACK_MIN) return { ok: false as const, code: "too_old" as const };

  const [outages, thresholds] = await Promise.all([getWaslOutages(), getThresholds()]);
  const pos = liveState(
    { id: v.id, branchId: v.branchId, status: v.status, odometerKm: v.odometerKm, hasDriver: true, silentSince: outages[v.id] ?? null },
    inv.at.getTime()
  );
  const fresh = Math.abs(pos.lastUpdate - inv.at.getTime()) <= GPS_WINDOW_MIN * 60_000;
  const phone = f.phoneLat != null && f.phoneLng != null;
  const station = inv.seller.slice(0, 80);
  const tx: s.FuelTransaction = {
    id: newId("f"),
    vehicleId: v.id,
    driverId,
    at: inv.at,
    // The receipt has no litres; at the pump price they follow from the total.
    liters: +(inv.totalSar / OFFICIAL_PRICE_SAR[v.fuelType]).toFixed(1),
    amountSar: inv.totalSar,
    vatSar: inv.vatSar,
    stationNameAr: station,
    stationNameEn: station,
    // No phone position: the station sits where the tracker is, and the
    // location stays unchecked rather than passed.
    stationLat: phone ? f.phoneLat! : pos.lat,
    stationLng: phone ? f.phoneLng! : pos.lng,
    vehicleLat: phone && fresh ? pos.lat : null,
    vehicleLng: phone && fresh ? pos.lng : null,
    odometerKm: Math.round(pos.odometerKm),
    source: "driver_log",
    // The same receipt twice hits the unique ref.
    cardRef: invoiceRef(inv),
    fuelType: v.fuelType,
    hasReceipt: true,
  };
  const saved = await db.insert(s.fuelTransactions).values(tx).onConflictDoNothing().returning({ id: s.fuelTransactions.id });
  if (!saved.length) return { ok: false as const, code: "duplicate" as const };
  const history = await db.select().from(s.fuelTransactions).where(eq(s.fuelTransactions.vehicleId, v.id));
  const flags = checkTransaction(tx, history, v, { consumptionTolerance: thresholds.fuelOverPct / 100, locationToleranceM: thresholds.fuelDistanceM });
  if (flags.length) await raiseAlert({ type: "fuel_anomaly", vehicleId: v.id, at: now, data: { transactionId: tx.id, flags } });
  return { ok: true as const };
}
