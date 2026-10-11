// Workshop reports (Reports → Workshops tab). Pure math over work-order rows
// the query layer loads; no database here.
//
// Definitions:
// - Cost: work orders completed in the period (completed or closed, with a
//   cost), counted in the Riyadh month they were completed.
// - Missing invoice: a closed order without the workshop's invoice number.
// - Stages: average hours between two timestamps on orders closed in the
//   period. A stage only counts orders that have both timestamps; a stage no
//   order has is left out.
// - Turnaround: hours from arrival at the workshop to completed.
// - On time: completed by the workshop's promised ready time (ETA), over
//   orders that had one.
// - Quote vs final: (final cost − quote) ÷ quote, averaged over orders with
//   both.
// - Comeback: a closed unplanned repair followed by another unplanned repair
//   on the same vehicle and system opened within 30 days of the close.
import { isPreventive } from "../maintenance/faults";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const RIYADH = 3 * HOUR;
export const COMEBACK_DAYS = 30;

export type WorkshopOrder = {
  id: string;
  number: number;
  vehicleId: string;
  workshopId: string | null;
  status: string;
  kind: string | null;
  serviceKeys: string[] | null;
  system: string | null;
  titleAr: string;
  titleEn: string;
  createdAt: Date;
  startedAt: Date | null;
  quotedAt: Date | null;
  approvalAt: Date | null;
  repairStartedAt: Date | null;
  completedAt: Date | null;
  closedAt: Date | null;
  etaAt: Date | null;
  costSar: number | null;
  quotePartsSar: number | null;
  quoteLaborSar: number | null;
  invoiceNo: string | null;
};

export const STAGES = ["toArrival", "diagnosis", "approval", "toRepair", "repair", "pickup"] as const;
export type StageKey = (typeof STAGES)[number];

// Each stage: from one timestamp to the next one in the cycle.
const STAGE_SPAN: Record<StageKey, (o: WorkshopOrder) => [Date | null, Date | null]> = {
  toArrival: (o) => [o.createdAt, o.startedAt],
  diagnosis: (o) => [o.startedAt, o.quotedAt],
  approval: (o) => [o.quotedAt, o.approvalAt],
  toRepair: (o) => [o.approvalAt ?? o.quotedAt, o.repairStartedAt],
  repair: (o) => [o.repairStartedAt, o.completedAt],
  pickup: (o) => [o.completedAt, o.closedAt],
};

export const monthKey = (d: Date) => new Date(d.getTime() + RIYADH).toISOString().slice(0, 7);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const inPeriod = (d: Date | null, from: Date, to: Date): d is Date => !!d && d >= from && d < to;

// The fault an order fixed: its picked system, or (older orders) its title.
const systemOf = (o: WorkshopOrder) => o.system ?? `title:${o.titleEn}`;

export type WorkshopCostOrder = { id: string; number: number; vehicleId: string; completedAt: Date; costSar: number; invoiceNo: string | null; missingInvoice: boolean };
export type WorkshopMonth = { workshopId: string; month: string; costSar: number; orders: WorkshopCostOrder[] };
export type WorkshopPerf = {
  workshopId: string;
  orders: number;
  turnaroundH: number | null;
  onTimePct: number | null;
  onTimeBase: number;
  quoteDiffPct: number | null;
  quoteBase: number;
  comebackPct: number | null;
  comebacks: number;
  repairs: number;
  missingInvoice: number;
};
export type StageAvg = { key: StageKey; hours: number; orders: number };

export function buildWorkshopReport(input: { from: Date; to: Date; orders: WorkshopOrder[]; allOrders: WorkshopOrder[] }) {
  const { from, to, orders, allOrders } = input;

  // 1. Cost per workshop per month.
  const months = new Map<string, WorkshopMonth>();
  for (const o of orders) {
    if (!o.workshopId || o.costSar == null || (o.status !== "completed" && o.status !== "closed")) continue;
    if (!inPeriod(o.completedAt, from, to)) continue;
    const month = monthKey(o.completedAt);
    const k = `${o.workshopId}|${month}`;
    const m = months.get(k) ?? { workshopId: o.workshopId, month, costSar: 0, orders: [] };
    m.costSar += o.costSar;
    m.orders.push({
      id: o.id,
      number: o.number,
      vehicleId: o.vehicleId,
      completedAt: o.completedAt,
      costSar: o.costSar,
      invoiceNo: o.invoiceNo,
      missingInvoice: o.status === "closed" && !o.invoiceNo?.trim(),
    });
    months.set(k, m);
  }
  const costByMonth = [...months.values()]
    .map((m) => ({ ...m, orders: m.orders.sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime()) }))
    .sort((a, b) => a.month.localeCompare(b.month) || b.costSar - a.costSar);

  // 2 and 3 look at orders closed in the period.
  const closed = orders.filter((o) => o.status === "closed" && inPeriod(o.closedAt, from, to));

  const stages: StageAvg[] = [];
  for (const key of STAGES) {
    const hours: number[] = [];
    for (const o of closed) {
      const [a, b] = STAGE_SPAN[key](o);
      if (a && b && b >= a) hours.push((b.getTime() - a.getTime()) / HOUR);
    }
    if (hours.length) stages.push({ key, hours: avg(hours)!, orders: hours.length });
  }

  // Unplanned repairs on every vehicle, for comebacks (a follow-up can fall
  // after the period ends).
  const repairsByVehicle = new Map<string, WorkshopOrder[]>();
  for (const o of allOrders) {
    if (o.status === "cancelled" || isPreventive(o)) continue;
    const list = repairsByVehicle.get(o.vehicleId) ?? [];
    list.push(o);
    repairsByVehicle.set(o.vehicleId, list);
  }
  const cameBack = (o: WorkshopOrder) =>
    (repairsByVehicle.get(o.vehicleId) ?? []).some(
      (n) =>
        n.id !== o.id &&
        systemOf(n) === systemOf(o) &&
        n.createdAt >= o.closedAt! &&
        n.createdAt.getTime() - o.closedAt!.getTime() <= COMEBACK_DAYS * DAY
    );

  const byWorkshop = new Map<string, WorkshopOrder[]>();
  for (const o of closed) {
    if (!o.workshopId) continue;
    byWorkshop.set(o.workshopId, [...(byWorkshop.get(o.workshopId) ?? []), o]);
  }
  const performance: WorkshopPerf[] = [...byWorkshop].map(([workshopId, os]) => {
    const turnaround = os.filter((o) => o.startedAt && o.completedAt).map((o) => (o.completedAt!.getTime() - o.startedAt!.getTime()) / HOUR);
    const withEta = os.filter((o) => o.etaAt && o.completedAt);
    const quoted = os
      .map((o) => ({ o, quote: (o.quotePartsSar ?? 0) + (o.quoteLaborSar ?? 0) }))
      .filter(({ o, quote }) => quote > 0 && o.costSar != null);
    const repairs = os.filter((o) => !isPreventive(o));
    const comebacks = repairs.filter(cameBack).length;
    return {
      workshopId,
      orders: os.length,
      turnaroundH: avg(turnaround),
      onTimePct: withEta.length ? (withEta.filter((o) => o.completedAt! <= o.etaAt!).length / withEta.length) * 100 : null,
      onTimeBase: withEta.length,
      quoteDiffPct: avg(quoted.map(({ o, quote }) => ((o.costSar! - quote) / quote) * 100)),
      quoteBase: quoted.length,
      comebackPct: repairs.length ? (comebacks / repairs.length) * 100 : null,
      comebacks,
      repairs: repairs.length,
      missingInvoice: os.filter((o) => !o.invoiceNo?.trim()).length,
    };
  });
  performance.sort((a, b) => b.orders - a.orders);

  const turnaroundH = avg(closed.filter((o) => o.startedAt && o.completedAt).map((o) => (o.completedAt!.getTime() - o.startedAt!.getTime()) / HOUR));
  return { costByMonth, stages, performance, turnaroundH, closedCount: closed.length };
}

export type WorkshopReport = ReturnType<typeof buildWorkshopReport>;
