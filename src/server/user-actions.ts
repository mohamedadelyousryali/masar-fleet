"use server";

// Users (Admin only): invite, resend, change role / branch, deactivate with
// a hand-over of open work. And the invitee's side: accept the invite.
// docs/ux/users-and-settings.md. Every change is written to the audit log.
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { activeAdminCount, openWorkFilters, openWorkOf } from "@/db/queries/users";
import {
  INVITE_TTL_DAYS,
  INVITE_TTL_MS,
  MIN_PASSWORD,
  handOverCandidates,
  inviteState,
  looksLikeEmail,
  normalEmail,
  removesLastAdmin,
  workToHandOver,
} from "@/domain/users/rules";
import { hasLocale } from "@/i18n/config";
import { sendInviteEmail } from "@/integrations/email";
import { requireAccess } from "@/lib/auth/guard";
import { afterSignIn } from "@/lib/auth/role-home";
import { hashSecret, newToken, tokenHash } from "@/lib/auth/secret";
import { startUserSession } from "@/lib/session";
import { logChange } from "./audit";
import { addEvent, newId } from "./incidents";
import { notifyIncident } from "./notifications";

const office = (l: string) => (hasLocale(l) ? l : "ar");
const refresh = () => revalidatePath("/[lang]", "layout");
const ROLES = s.roleEnum.enumValues;
const isRole = (r: string): r is s.Role => (ROLES as readonly string[]).includes(r);

async function origin() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

async function branchOrNull(id: string | null | undefined) {
  if (!id) return null;
  const [b] = await db.select({ id: s.branches.id }).from(s.branches).where(eq(s.branches.id, id));
  if (!b) throw new Error("Unknown branch");
  return b.id;
}

// A fresh link for an invite: new token, sent now, valid 7 days.
async function issueInvite(invite: Pick<s.Invite, "id" | "email">, inviter: s.User, locale: string) {
  const token = newToken();
  const now = new Date();
  await db
    .update(s.invites)
    .set({ tokenHash: tokenHash(token), sentAt: now, expiresAt: new Date(now.getTime() + INVITE_TTL_MS) })
    .where(eq(s.invites.id, invite.id));
  await sendInviteEmail(invite.email, inviter.nameEn, `${await origin()}/${office(locale)}/invite?token=${token}`, INVITE_TTL_DAYS);
}

export type InviteResult =
  | { ok: true; email: string; days: number }
  | { ok: false; code: "name" | "email" | "alreadyUser" | "pending"; email?: string; inviteId?: string };

// Users → Invite. Already a user → say so. Invite waiting → offer Resend.
// Otherwise a pending invite, valid 7 days, and the email with the link.
export async function inviteUserAction(input: { name: string; email: string; role: string; branchId: string | null; locale: string }): Promise<InviteResult> {
  const admin = await requireAccess("users");
  const name = input.name.trim().replace(/\s+/g, " ");
  const email = normalEmail(input.email);
  if (!name) return { ok: false, code: "name" };
  if (!looksLikeEmail(email)) return { ok: false, code: "email" };
  if (!isRole(input.role)) throw new Error("Unknown role");
  const branchId = await branchOrNull(input.branchId);

  const [user] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email));
  if (user) return { ok: false, code: "alreadyUser", email };
  const [open] = await db.select().from(s.invites).where(and(eq(s.invites.email, email), isNull(s.invites.acceptedAt)));
  if (open && inviteState(open) === "pending") return { ok: false, code: "pending", email, inviteId: open.id };

  // An expired invite to the same email is reused with the new details.
  const id = open?.id ?? newId("inv");
  const details = { name, role: input.role, branchId, invitedByUserId: admin.id };
  if (open) await db.update(s.invites).set(details).where(eq(s.invites.id, id));
  else await db.insert(s.invites).values({ id, email, ...details, tokenHash: newToken(), sentAt: new Date(), expiresAt: new Date() });
  await issueInvite({ id, email }, admin, input.locale);
  await logChange(admin.id, "user.invited", id, { email, role: input.role, branchId });
  refresh();
  return { ok: true, email, days: INVITE_TTL_DAYS };
}

// Pending or expired: a new link, valid another 7 days from now.
export async function resendInviteAction(inviteId: string, locale: string) {
  const admin = await requireAccess("users");
  const [invite] = await db.select().from(s.invites).where(and(eq(s.invites.id, inviteId), isNull(s.invites.acceptedAt)));
  if (!invite) throw new Error("Invite not found");
  await issueInvite(invite, admin, locale);
  await logChange(admin.id, "user.invite_resent", invite.id, { email: invite.email });
  refresh();
  return { ok: true as const, email: invite.email, days: INVITE_TTL_DAYS };
}

export type AcceptResult = { error?: "short" | "mismatch" | "expired" | "alreadyUser" } | undefined;

// The invitee opens the link, sets a password and lands on their role's home.
export async function acceptInviteAction(_: AcceptResult, form: FormData): Promise<AcceptResult> {
  const locale = office(String(form.get("locale")));
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < MIN_PASSWORD) return { error: "short" };
  if (password !== confirm) return { error: "mismatch" };
  const [invite] = await db
    .select()
    .from(s.invites)
    .where(and(eq(s.invites.tokenHash, tokenHash(token)), isNull(s.invites.acceptedAt), gt(s.invites.expiresAt, new Date())));
  if (!invite) return { error: "expired" };
  const [existing] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, invite.email));
  if (existing) return { error: "alreadyUser" };

  const userId = newId("u");
  // One name typed by the Admin; the person can set the other language in Settings → Profile.
  await db.insert(s.users).values({
    id: userId,
    nameAr: invite.name,
    nameEn: invite.name,
    role: invite.role,
    branchId: invite.branchId,
    email: invite.email,
    passwordHash: await hashSecret(password),
  });
  await db.update(s.invites).set({ acceptedAt: new Date(), userId }).where(eq(s.invites.id, invite.id));
  // The invite's history now belongs to the user it created.
  await db.update(s.auditLog).set({ targetId: userId }).where(eq(s.auditLog.targetId, invite.id));
  await logChange(userId, "user.joined", userId, { inviteId: invite.id });
  await startUserSession(userId);
  refresh();
  redirect(afterSignIn(locale, invite.role));
}

export type UpdateUserResult =
  | { ok: true }
  | { ok: false; code: "name" | "self" | "lastAdmin" | "handover" | "noChange" }
  | { ok: false; code: "email" | "alreadyUser" | "pending"; email?: string };

type Change = { role: s.Role; branchId: string | null; active: boolean; nameAr?: string; nameEn?: string; email?: string };

// Users → edit sheet: rename, change email / role / branch, or deactivate /
// reactivate. The last active Admin can't be removed or downgraded. Open
// work the person will no longer be able to act on is handed over first
// (Ops Manager by default). Access is read from the database on every
// request, so the change applies from their next click; a deactivated user
// is signed out (lib/session.ts).
export async function updateUserAction(input: {
  userId: string;
  role: string;
  branchId: string | null;
  active: boolean;
  nameAr?: string;
  nameEn?: string;
  email?: string;
  handOverTo?: string | null;
}): Promise<UpdateUserResult> {
  const admin = await requireAccess("users");
  if (!isRole(input.role)) throw new Error("Unknown role");
  const [target] = await db.select().from(s.users).where(eq(s.users.id, input.userId));
  if (!target) throw new Error("User not found");
  const clean = (v: string | undefined) => (v === undefined ? undefined : v.trim().replace(/\s+/g, " "));
  const change: Change = { role: input.role, branchId: await branchOrNull(input.branchId), active: input.active, nameAr: clean(input.nameAr), nameEn: clean(input.nameEn) };
  if (change.nameAr === "" || change.nameEn === "") return { ok: false, code: "name" };
  if (input.email !== undefined && normalEmail(input.email) !== target.email) {
    const email = normalEmail(input.email);
    if (!looksLikeEmail(email)) return { ok: false, code: "email" };
    const [taken] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email));
    if (taken) return { ok: false, code: "alreadyUser", email };
    const [invited] = await db.select({ id: s.invites.id }).from(s.invites).where(and(eq(s.invites.email, email), isNull(s.invites.acceptedAt)));
    if (invited) return { ok: false, code: "pending", email };
    change.email = email;
  }
  const r = await applyChange(admin, target, change, input.handOverTo ?? null);
  if (r.ok) refresh();
  return r;
}

async function applyChange(admin: s.User, target: s.User, change: Change, handOverTo: string | null): Promise<UpdateUserResult> {
  const nameAr = change.nameAr ?? target.nameAr;
  const nameEn = change.nameEn ?? target.nameEn;
  const renamed = nameAr !== target.nameAr || nameEn !== target.nameEn;
  const email = change.email ?? target.email;
  if (!renamed && email === target.email && change.role === target.role && change.branchId === target.branchId && change.active === target.active) return { ok: false, code: "noChange" };
  if (target.id === admin.id && !change.active) return { ok: false, code: "self" };
  if (removesLastAdmin(target, change, await activeAdminCount())) return { ok: false, code: "lastAdmin" };

  const kinds = workToHandOver(await openWorkOf(target.id), change);
  let to: s.User | undefined;
  if (kinds.length) {
    const everyone = await db.select().from(s.users);
    to = handOverCandidates(everyone, target.id, kinds).find((u) => u.id === handOverTo);
    if (!to) return { ok: false, code: "handover" };
  }

  const now = new Date();
  if (to) {
    const f = openWorkFilters(target.id);
    let count = 0;
    if (kinds.includes("incidents")) {
      const moved = await db.select({ id: s.incidents.id }).from(s.incidents).where(f.incidents);
      // A fresh time limit for the new assignee, as with any reassignment:
      // the escalation ladder starts over and they must act in time. They
      // hear about each one through the bell (server/notifications.ts).
      await db
        .update(s.incidents)
        .set({ assigneeUserId: to.id, assignedAt: now, actedAt: null, escalationLevel: 0, escalatedAt: null })
        .where(f.incidents);
      for (const m of moved) {
        await addEvent(m.id, "assigned", { from: target.id, to: to.id, handover: true }, { userId: admin.id }, now);
        await notifyIncident(m.id, "assigned", { at: now, data: { by: admin.id } });
      }
      count += moved.length;
    }
    if (kinds.includes("workOrders")) count += (await db.update(s.workOrders).set({ ownerUserId: to.id }).where(f.workOrders).returning({ id: s.workOrders.id })).length;
    if (kinds.includes("trips")) count += (await db.update(s.trips).set({ ownerUserId: to.id }).where(f.trips).returning({ id: s.trips.id })).length;
    await logChange(admin.id, "work.handed_over", target.id, { to: to.id, kinds, count });
  }

  await db
    .update(s.users)
    .set({
      nameAr,
      nameEn,
      email,
      role: change.role,
      branchId: change.branchId,
      active: change.active,
      ...(change.active && !target.active ? { failedSignIns: 0, lockedUntil: null } : {}),
    })
    .where(eq(s.users.id, target.id));
  if (renamed) await logChange(admin.id, "user.renamed", target.id, { from: target.nameEn, to: nameEn });
  if (email !== target.email) await logChange(admin.id, "user.email_changed", target.id, { from: target.email, to: email });
  if (change.role !== target.role) await logChange(admin.id, "user.role_changed", target.id, { from: target.role, to: change.role });
  if (change.branchId !== target.branchId) await logChange(admin.id, "user.branch_changed", target.id, { from: target.branchId, to: change.branchId });
  if (change.active !== target.active) await logChange(admin.id, change.active ? "user.reactivated" : "user.deactivated", target.id);
  return { ok: true };
}

export type InviteEditResult =
  | { ok: true; resent: boolean; email: string; days: number }
  | { ok: false; code: "name" | "email" | "alreadyUser" | "pending" | "noChange"; email?: string };

// Users → an invited row → edit sheet. Changing the email sends the invite
// again to the new address (the old link stops working).
export async function updateInviteAction(input: { inviteId: string; name: string; email: string; role: string; branchId: string | null; locale: string }): Promise<InviteEditResult> {
  const admin = await requireAccess("users");
  const [invite] = await db.select().from(s.invites).where(and(eq(s.invites.id, input.inviteId), isNull(s.invites.acceptedAt)));
  if (!invite) throw new Error("Invite not found");
  const name = input.name.trim().replace(/\s+/g, " ");
  const email = normalEmail(input.email);
  if (!name) return { ok: false, code: "name" };
  if (!looksLikeEmail(email)) return { ok: false, code: "email" };
  if (!isRole(input.role)) throw new Error("Unknown role");
  const branchId = await branchOrNull(input.branchId);
  const emailChanged = email !== invite.email;
  if (!emailChanged && name === invite.name && input.role === invite.role && branchId === invite.branchId) return { ok: false, code: "noChange" };
  if (emailChanged) {
    const [user] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email));
    if (user) return { ok: false, code: "alreadyUser", email };
    const [other] = await db.select({ id: s.invites.id }).from(s.invites).where(and(eq(s.invites.email, email), isNull(s.invites.acceptedAt)));
    if (other) return { ok: false, code: "pending", email };
  }
  await db.update(s.invites).set({ name, email, role: input.role, branchId }).where(eq(s.invites.id, invite.id));
  if (emailChanged) await issueInvite({ id: invite.id, email }, admin, input.locale);
  await logChange(admin.id, "user.invite_updated", invite.id, { emailChanged, role: input.role, branchId });
  refresh();
  return { ok: true, resent: emailChanged, email, days: INVITE_TTL_DAYS };
}

// Users → an invited row → Revoke: the link stops working and the row goes.
export async function revokeInviteAction(inviteId: string) {
  const admin = await requireAccess("users");
  const [invite] = await db.select().from(s.invites).where(and(eq(s.invites.id, inviteId), isNull(s.invites.acceptedAt)));
  if (!invite) throw new Error("Invite not found");
  await db.delete(s.invites).where(eq(s.invites.id, invite.id));
  await logChange(admin.id, "user.invite_revoked", invite.id, { email: invite.email });
  refresh();
  return { ok: true as const, email: invite.email };
}

// Users → bulk bar. Each row is changed on its own; the ones a rule stops
// (yourself, the last Admin, open work that needs a hand-over, an invite
// for activate/deactivate) are skipped and counted, never half-done.
export async function bulkUsersAction(input: {
  userIds: string[];
  inviteIds: string[];
  op: "role" | "activate" | "deactivate";
  role?: string;
}): Promise<{ ok: true; done: number; skipped: number }> {
  const admin = await requireAccess("users");
  if (input.op === "role" && !isRole(input.role ?? "")) throw new Error("Unknown role");
  let done = 0;
  let skipped = 0;
  for (const id of input.userIds) {
    const [target] = await db.select().from(s.users).where(eq(s.users.id, id));
    if (!target) continue;
    const change: Change = {
      role: input.op === "role" ? (input.role as s.Role) : target.role,
      branchId: target.branchId,
      active: input.op === "role" ? target.active : input.op === "activate",
    };
    const r = await applyChange(admin, target, change, null);
    if (r.ok) done++;
    else if (r.code !== "noChange") skipped++;
  }
  if (input.op === "role") {
    for (const id of input.inviteIds) {
      const [invite] = await db.select().from(s.invites).where(and(eq(s.invites.id, id), isNull(s.invites.acceptedAt)));
      if (!invite || invite.role === input.role) continue;
      await db.update(s.invites).set({ role: input.role as s.Role }).where(eq(s.invites.id, id));
      await logChange(admin.id, "user.invite_updated", id, { emailChanged: false, role: input.role, branchId: invite.branchId });
      done++;
    }
  } else skipped += input.inviteIds.length;
  refresh();
  return { ok: true, done, skipped };
}
