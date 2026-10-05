import "server-only";
import { and, gte, inArray, isNotNull, isNull } from "drizzle-orm";
import { db } from "../client";
import * as s from "../schema";
import { scoreDriver, type DriverScore } from "@/domain/drivers/score";

const DAY = 86_400_000;
export const SCORE_WINDOW_DAYS = 30;

type Evidence = {
  lateTrips: { id: string; number: number; customerAr: string; customerEn: string; windowEnd: Date; deliveredAt: Date | null; status: string }[];
  tripsDone: number;
  fuel: { id: string; number: number; openedAt: Date }[];
  idle: { id: string; number: number; openedAt: Date }[];
  safety: { id: string; number: number; openedAt: Date }[];
};

export type DriverScorecard = {
  driverId: string;
  vehicleId: string | null;
  current: DriverScore;
  previous: DriverScore;
  evidence: Evidence;
};

// Scores for every driver over the last 30 days, plus the 30 days before
// (for the trend arrow). Vehicle incidents count against whoever drives
// that vehicle now: fine for a demo where assignments rarely change; a real
// system would match the incident time to the assignment history.
export async function driverScorecards(now = new Date()): Promise<Map<string, DriverScorecard>> {
  const since = new Date(now.getTime() - SCORE_WINDOW_DAYS * DAY);
  const prevSince = new Date(since.getTime() - SCORE_WINDOW_DAYS * DAY);
  const [drivers, assignments, trips, incidents] = await Promise.all([
    db.select().from(s.drivers),
    db.select().from(s.driverAssignments).where(isNull(s.driverAssignments.endedAt)),
    db
      .select({
        id: s.trips.id,
        number: s.trips.number,
        driverId: s.trips.driverId,
        customerAr: s.trips.customerAr,
        customerEn: s.trips.customerEn,
        windowStart: s.trips.windowStart,
        windowEnd: s.trips.windowEnd,
        deliveredAt: s.trips.deliveredAt,
        status: s.trips.status,
      })
      .from(s.trips)
      .where(and(isNotNull(s.trips.driverId), gte(s.trips.windowStart, prevSince), inArray(s.trips.status, ["delivered", "failed"]))),
    db
      .select({
        id: s.incidents.id,
        number: s.incidents.number,
        vehicleId: s.incidents.vehicleId,
        primaryType: s.incidents.primaryType,
        severity: s.incidents.severity,
        openedAt: s.incidents.openedAt,
        status: s.incidents.status,
        closeKind: s.incidents.closeKind,
      })
      .from(s.incidents)
      .where(gte(s.incidents.openedAt, prevSince)),
  ]);

  const out = new Map<string, DriverScorecard>();
  for (const d of drivers) {
    const vehicleId = assignments.find((a) => a.driverId === d.id)?.vehicleId ?? null;
    const build = (from: Date, to: Date) => {
      const inWindow = (at: Date) => at >= from && at < to;
      const mineTrips = trips.filter((t) => t.driverId === d.id && inWindow(t.windowStart));
      const onTime = (t: (typeof mineTrips)[number]) => t.status === "delivered" && !!t.deliveredAt && t.deliveredAt <= t.windowEnd;
      // Incidents closed as "nothing needed" were false alarms: they don't count.
      const vehicleIncidents = incidents.filter(
        (i) => vehicleId && i.vehicleId === vehicleId && inWindow(i.openedAt) && i.closeKind !== "no_action"
      );
      const pick = (i: (typeof vehicleIncidents)[number]) => ({ id: i.id, number: i.number, openedAt: i.openedAt });
      const evidence: Evidence = {
        lateTrips: mineTrips.filter((t) => !onTime(t)).sort((a, b) => b.windowEnd.getTime() - a.windowEnd.getTime()),
        tripsDone: mineTrips.length,
        fuel: vehicleIncidents.filter((i) => i.primaryType === "fuel_anomaly").map(pick),
        idle: [], // "idle too long" alerts were removed from the product
        // Emergencies (SOS, hard impact). Older rows raised an accident report
        // as a critical driver issue.
        safety: vehicleIncidents
          .filter((i) => i.primaryType === "sos" || i.primaryType === "hard_impact" || (i.primaryType === "driver_issue" && i.severity === "critical"))
          .map(pick),
      };
      const score = scoreDriver({
        behaviour: d.score,
        trips: mineTrips.map((t) => ({ onTime: onTime(t) })),
        fuelAnomalies: evidence.fuel.length,
        idleAlerts: evidence.idle.length,
        safetyEvents: evidence.safety.length,
      });
      return { score, evidence };
    };
    const current = build(since, new Date(now.getTime() + 1));
    const previous = build(prevSince, since);
    out.set(d.id, { driverId: d.id, vehicleId, current: current.score, previous: previous.score, evidence: current.evidence });
  }
  return out;
}
