import "server-only";
import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { audience, type NotificationKind } from "@/domain/incident/audience";
import { sendPush } from "@/integrations/push";
import { quoteLevel } from "@/domain/maintenance/work-order";
import { getThresholds } from "./settings";

// Tell the right people about an incident (domain/incident/audience.ts):
// one bell row each, and a phone push where the rules say so. The one way
// every incident flow notifies (new, assigned, critical, escalation, SOS).
// `to` names the people explicitly (escalation picks the next step on the
// ladder); they all get the push. Each person's Settings > Notifications
// choices apply: no push when push is off, no bell row when in-app is off.
export async function notifyIncident(
  incidentId: string,
  kind: NotificationKind,
  opts: { except?: string[]; to?: string[]; body?: string; data?: Record<string, unknown>; at?: Date } = {}
) {
  const [inc] = await db.select().from(s.incidents).where(eq(s.incidents.id, incidentId));
  if (!inc) return;
  const people = await db
    .select({ id: s.users.id, role: s.users.role, active: s.users.active, notifyPush: s.users.notifyPush, notifyInApp: s.users.notifyInApp })
    .from(s.users);
  const pref = new Map(people.map((p) => [p.id, p]));
  const picked = opts.to ? [...new Set(opts.to)].map((userId) => ({ userId, push: true })) : audience(kind, inc, people);
  const to = picked.filter((r) => !opts.except?.includes(r.userId) && pref.get(r.userId)?.active);
  if (!to.length) return;
  const at = opts.at ?? new Date();
  const bell = to.filter((r) => pref.get(r.userId)?.notifyInApp !== false);
  const push = to.filter((r) => r.push && pref.get(r.userId)?.notifyPush !== false);
  if (bell.length) {
    await db.insert(s.notifications).values(
      bell.map((r) => ({
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        userId: r.userId,
        incidentId,
        kind,
        push: push.some((p) => p.userId === r.userId),
        data: opts.data ?? {},
        createdAt: at,
      }))
    );
  }
  await sendPush(
    push.map((r) => r.userId),
    { title: `INC-${inc.number}`, body: opts.body ?? kind, url: `/incidents/${incidentId}` }
  );
}

// The maintenance cycle (docs/ux/maintenance-cycle-build.md, Notifications).
export type WorkOrderNotificationKind =
  | "wo_arrived"
  | "wo_declined"
  | "wo_late"
  | "wo_quote_pending"
  | "wo_quote_decided"
  | "wo_collected"
  | "wo_not_ok";

const WO_PUSH: WorkOrderNotificationKind[] = ["wo_not_ok"];

// Tell the right people about a work order: the owner and/or Maintenance
// (of the vehicle's branch, or all branches), or the quote's approvers.
// Same preferences as notifyIncident: no bell row when in-app is off, no
// push when push is off.
export async function notifyWorkOrder(
  workOrderId: string,
  kind: WorkOrderNotificationKind,
  data: Record<string, unknown> = {},
  opts: { except?: string[]; at?: Date } = {}
) {
  const [row] = await db
    .select({ wo: s.workOrders, branchId: s.vehicles.branchId, plateLetters: s.vehicles.plateLetters, plateNumber: s.vehicles.plateNumber })
    .from(s.workOrders)
    .innerJoin(s.vehicles, eq(s.vehicles.id, s.workOrders.vehicleId))
    .where(eq(s.workOrders.id, workOrderId));
  if (!row) return;
  const { wo } = row;
  const people = await db
    .select({ id: s.users.id, role: s.users.role, branchId: s.users.branchId, active: s.users.active, notifyPush: s.users.notifyPush, notifyInApp: s.users.notifyInApp })
    .from(s.users);
  const inBranch = (p: (typeof people)[number]) => !p.branchId || p.branchId === row.branchId;
  let ids: string[];
  if (kind === "wo_quote_pending") {
    const level = quoteLevel(wo, await getThresholds());
    ids = people.filter((p) => p.role === (level === "finance" ? "finance" : "ops_manager") && inBranch(p)).map((p) => p.id);
  } else if (kind === "wo_quote_decided") {
    ids = wo.ownerUserId ? [wo.ownerUserId] : [];
  } else {
    ids = [...(wo.ownerUserId ? [wo.ownerUserId] : []), ...people.filter((p) => p.role === "maintenance" && inBranch(p)).map((p) => p.id)];
  }
  const pref = new Map(people.map((p) => [p.id, p]));
  const to = [...new Set(ids)].filter((id) => pref.get(id)?.active && !opts.except?.includes(id));
  if (!to.length) return;
  const wantPush = WO_PUSH.includes(kind);
  const bell = to.filter((id) => pref.get(id)?.notifyInApp !== false);
  const push = wantPush ? to.filter((id) => pref.get(id)?.notifyPush !== false) : [];
  const at = opts.at ?? new Date();
  if (bell.length) {
    await db.insert(s.notifications).values(
      bell.map((userId) => ({
        id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
        userId,
        workOrderId,
        kind,
        push: push.includes(userId),
        data,
        createdAt: at,
      }))
    );
  }
  await sendPush(push, { title: `WO-${wo.number} · ${row.plateNumber} ${row.plateLetters}`, body: kind, url: `/maintenance?wo=${workOrderId}` });
}

type Named = { id: string; nameAr: string; nameEn: string };
type BellBase = { notification: s.Notification; plate: { letters: string; number: string } | null; by: Named | null };
export type NotificationRow =
  | (BellBase & { type: "incident"; incident: { id: string; number: number; primaryType: s.AlertType; severity: s.Severity }; workOrder: null })
  | (BellBase & { type: "work_order"; incident: null; workOrder: { id: string; number: number; status: s.WorkOrderStatus } });

// The bell: newest first, with what each one is about. A row is about an
// incident or a work order (`type`); the plate is the vehicle's either way.
export async function listNotifications(userId: string, limit = 15) {
  const [rows, users] = await Promise.all([
    db
      .select({
        notification: s.notifications,
        incident: { id: s.incidents.id, number: s.incidents.number, primaryType: s.incidents.primaryType, severity: s.incidents.severity },
        workOrder: { id: s.workOrders.id, number: s.workOrders.number, status: s.workOrders.status },
        plate: { letters: s.vehicles.plateLetters, number: s.vehicles.plateNumber },
      })
      .from(s.notifications)
      .leftJoin(s.incidents, eq(s.incidents.id, s.notifications.incidentId))
      .leftJoin(s.workOrders, eq(s.workOrders.id, s.notifications.workOrderId))
      .leftJoin(s.vehicles, or(eq(s.vehicles.id, s.incidents.vehicleId), eq(s.vehicles.id, s.workOrders.vehicleId)))
      .where(eq(s.notifications.userId, userId))
      .orderBy(desc(s.notifications.createdAt))
      .limit(limit),
    db.select({ id: s.users.id, nameAr: s.users.nameAr, nameEn: s.users.nameEn }).from(s.users),
  ]);
  // Who caused it (e.g. who assigned it to you), when the row says.
  return rows.flatMap((r): NotificationRow[] => {
    const by = users.find((u) => u.id === r.notification.data.by) ?? null;
    const plate = r.plate?.number ? { letters: r.plate.letters, number: r.plate.number } : null;
    if (r.incident?.id) return [{ type: "incident" as const, notification: r.notification, incident: r.incident, workOrder: null, plate, by }];
    if (r.workOrder?.id) return [{ type: "work_order" as const, notification: r.notification, incident: null, workOrder: r.workOrder, plate, by }];
    return [];
  });
}


export async function unreadCount(userId: string) {
  return (await unreadRows(userId)).length;
}

// Critical, SOS and escalations: the ones that need someone now.
export const isCriticalKind = (kind: string) => kind === "critical" || kind === "sos" || kind.startsWith("escalat");

// The bell badge: how many unread, and how many of those are critical.
export async function unreadSummary(userId: string) {
  const rows = await unreadRows(userId);
  return { all: rows.length, critical: rows.filter((r) => isCriticalKind(r.kind)).length };
}

function unreadRows(userId: string) {
  return db
    .select({ kind: s.notifications.kind })
    .from(s.notifications)
    .where(and(eq(s.notifications.userId, userId), isNull(s.notifications.readAt)));
}

// Opening an incident reads its notifications; "Mark all read" reads them all.
export async function markRead(userId: string, incidentIds?: string[]) {
  await db
    .update(s.notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(s.notifications.userId, userId),
        isNull(s.notifications.readAt),
        incidentIds ? inArray(s.notifications.incidentId, incidentIds) : undefined
      )
    );
}

// Opening a work order reads its notifications.
export async function markWorkOrderRead(userId: string, workOrderIds: string[]) {
  if (!workOrderIds.length) return;
  await db
    .update(s.notifications)
    .set({ readAt: new Date() })
    .where(and(eq(s.notifications.userId, userId), isNull(s.notifications.readAt), inArray(s.notifications.workOrderId, workOrderIds)));
}
