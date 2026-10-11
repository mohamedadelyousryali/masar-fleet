"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { requireDriver } from "@/lib/session";
import { requireAccess } from "@/lib/auth/guard";
import { currentDriverOf, declineDropoff, recordArrival, recordPickup, type CycleCode } from "./operations";

// The maintenance cycle's drop-off and pickup (docs/ux/maintenance-cycle-build.md):
// the driver confirms in the app, or the office records it for them.

const refresh = () => revalidatePath("/[lang]", "layout");

export type CycleActionResult = { ok: true } | { ok: false; code: CycleCode };

type Pickup = { odometerKm: number; ok: boolean; note?: string | null };

// A driver may only act on an order for the vehicle they drive now.
async function driverOrder(woId: string) {
  const driver = await requireDriver();
  const [wo] = await db.select({ vehicleId: s.workOrders.vehicleId }).from(s.workOrders).where(eq(s.workOrders.id, woId));
  if (!wo || (await currentDriverOf(wo.vehicleId)) !== driver.id) return null;
  return driver;
}

const done = (r: CycleActionResult): CycleActionResult => {
  if (r.ok) refresh();
  return r.ok ? { ok: true } : { ok: false, code: r.code };
};

// ---------- driver ----------

export async function driverArrivedAction(woId: string): Promise<CycleActionResult> {
  const driver = await driverOrder(woId);
  if (!driver) return { ok: false, code: "not_allowed" };
  return done(await recordArrival(woId, "driver", { driverId: driver.id }));
}

export async function driverDeclineAction(woId: string, reason: string): Promise<CycleActionResult> {
  const driver = await driverOrder(woId);
  if (!driver) return { ok: false, code: "not_allowed" };
  return done(await declineDropoff(woId, String(reason ?? "").slice(0, 500), driver.id));
}

export async function driverCollectedAction(woId: string, input: Pickup): Promise<CycleActionResult> {
  const driver = await driverOrder(woId);
  if (!driver) return { ok: false, code: "not_allowed" };
  return done(await recordPickup(woId, { by: "driver", ...clean(input) }, { driverId: driver.id }));
}

// ---------- office ----------

export async function officeRecordArrivalAction(woId: string): Promise<CycleActionResult> {
  const user = await requireAccess("maintenance");
  return done(await recordArrival(woId, "office", { userId: user.id }));
}

export async function officeRecordPickupAction(woId: string, input: Pickup): Promise<CycleActionResult> {
  const user = await requireAccess("maintenance");
  return done(await recordPickup(woId, { by: "office", ...clean(input) }, { userId: user.id }));
}

// Inputs come from the client: numbers as numbers, the note kept short.
function clean(input: Pickup) {
  return {
    odometerKm: Math.round(Number(input?.odometerKm)),
    ok: input?.ok === true,
    note: typeof input?.note === "string" ? input.note.slice(0, 500) : null,
  };
}
