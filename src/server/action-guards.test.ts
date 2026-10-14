// Inventory of every exported Server Action and the guard it calls first.
// Server Actions are public POST endpoints, so this pins who may call each one:
//   "act:<module>" / "view:<module>"  requireAccess(module, level) — see the
//                                     role × module matrix in permissions.test.ts
//   "user"    any signed-in office user, whatever their role (requireUser)
//   "demo"    demo mode on and an admin or ops manager (requireDemoAdmin)
//   "driver"  any signed-in driver (requireDriver)
//   "public"  no session needed
// Read from the source (the actions import the database), following calls to
// helpers in the same file. Adding an action, or changing its guard, means
// updating EXPECTED on purpose.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MODULES } from "@/lib/auth/permissions";

const SERVER = fileURLToPath(new URL(".", import.meta.url));

const EXPECTED: Record<string, string> = {
  // actions.ts
  incidentAction: "act:incidents",
  openNotificationAction: "user",
  markAllReadAction: "user",
  assignIncidentAction: "act:incidents",
  addIncidentNote: "act:incidents",
  fuelVerdictAction: "act:fuel",
  importFuelAction: "act:fuel",
  askDriverFuelAction: "act:fuel",
  fuelAnswerAction: "act:fuel",
  confirmFuelWorkOrderAction: "act:fuel",
  createWorkOrderAction: "act:maintenance",
  setQuoteAction: "act:maintenance",
  decideQuoteAction: "view:maintenance", // plus canApproveQuote(role)
  setWorkOrderDetailsAction: "act:maintenance",
  moveWorkOrderAction: "act:maintenance",
  setWorkshopAction: "act:maintenance",
  addIssueToWorkOrderAction: "act:maintenance",
  dismissIssueAction: "act:maintenance",
  assignTripAction: "act:shipments",
  createShipmentAction: "act:shipments",
  editShipmentAction: "act:shipments",
  importShipmentsAction: "act:shipments",
  deletePendingImportAction: "act:shipments",
  quickEditShipmentAction: "act:shipments",
  cancelShipmentAction: "act:shipments",
  sendMessageAction: "act:messages",
  // Demo levers: off unless DEMO_MODE=true, then admin or ops manager only.
  playHeroAction: "demo",
  cutWaslAction: "demo",
  restoreWaslAction: "demo",
  hardImpactAction: "demo",
  resetDemoAction: "demo",
  driverAckAction: "driver",
  driverReportAction: "driver",
  driverSosStartAction: "driver",
  driverSosAnswerAction: "driver",
  driverSosCloseAction: "driver",
  driverTripAction: "driver",
  driverFuelLogAction: "driver",
  driverFailAction: "driver",
  // auth-actions.ts: signing in needs no session. demoSignInAction and
  // driverDemoSignInAction sign in as any user/driver id without a password
  // (docs/archive/audit-2026-10/dev.md R1). Known issue.
  signInAction: "public",
  demoSignInAction: "public",
  signOutAction: "public",
  requestResetAction: "public",
  resetPasswordAction: "public",
  driverSignInAction: "public",
  driverDemoSignInAction: "public",
  driverSignOutAction: "public",
  requestPinCodeAction: "public",
  resetPinAction: "public",
  // driver-maintenance.ts
  driverArrivedAction: "driver",
  driverDeclineAction: "driver",
  driverCollectedAction: "driver",
  officeRecordArrivalAction: "act:maintenance",
  officeRecordPickupAction: "act:maintenance",
  // fuel-panel-actions.ts
  askDriverAboutFillAction: "act:fuel",
  fillNotAProblemAction: "act:fuel",
  fillNoteAction: "act:fuel",
  fillWorkOrderAction: "act:fuel",
  // planning-actions.ts
  createServiceWorkOrderAction: "act:maintenance",
  // report-actions.ts: saved reports need reports:view, then ownership.
  saveReportAction: "view:reports",
  updateReportAction: "view:reports",
  renameReportAction: "view:reports",
  shareReportAction: "view:reports",
  deleteReportAction: "view:reports",
  // settings-actions.ts
  updateProfileAction: "user",
  updateNotificationsAction: "user",
  changePasswordAction: "user",
  previewThresholdsAction: "act:workspace",
  saveThresholdsAction: "act:workspace",
  resetThresholdsAction: "act:workspace",
  addBranchAction: "act:workspace",
  deleteBranchAction: "act:workspace",
  // user-actions.ts: accepting an invite uses the emailed token, not a session.
  inviteUserAction: "act:users",
  resendInviteAction: "act:users",
  acceptInviteAction: "public",
  updateUserAction: "act:users",
  updateInviteAction: "act:users",
  revokeInviteAction: "act:users",
  bulkUsersAction: "act:users",
  // workshop-actions.ts
  addWorkshopAction: "act:workspace",
  updateWorkshopAction: "act:workspace",
};

type Fn = { name: string; exported: boolean; body: string };

// Top-level declarations: each runs until the next line that starts a new one.
function topLevel(src: string): Fn[] {
  const lines = src.split("\n");
  const out: Fn[] = [];
  let cur: Fn | null = null;
  for (const line of lines) {
    const m = /^(export )?(?:async )?(?:function (\w+)|const (\w+) =)/.exec(line);
    if (m || /^(export |type |import |\/\/)/.test(line)) {
      if (cur) out.push(cur);
      cur = m ? { name: m[2] ?? m[3], exported: !!m[1] && !!m[2], body: "" } : null;
    }
    if (cur) cur.body += line + "\n";
  }
  if (cur) out.push(cur);
  return out;
}

function guardsOf(file: string): Record<string, string> {
  const fns = topLevel(readFileSync(join(SERVER, file), "utf8"));
  const byName = new Map(fns.map((f) => [f.name, f]));
  const direct = (body: string) => {
    const access = [...body.matchAll(/requireAccess\(\s*"(\w+)"(?:\s*,\s*"(\w+)")?\s*\)/g)].map(
      (m) => `${m[2] ?? "act"}:${m[1]}`
    );
    if (access.length) return access;
    if (/DEMO_ROLES/.test(body)) return ["demo"];
    if (/requireUser\(\)/.test(body)) return ["user"];
    if (/requireDriver\(\)/.test(body)) return ["driver"];
    return [];
  };
  const resolve = (name: string, seen = new Set<string>()): string[] => {
    const fn = byName.get(name);
    if (!fn || seen.has(name)) return [];
    seen.add(name);
    const own = direct(fn.body);
    if (own.length) return own;
    for (const other of byName.keys()) {
      if (other !== name && new RegExp(`\\b${other}\\(`).test(fn.body)) {
        const g = resolve(other, seen);
        if (g.length) return g;
      }
    }
    return [];
  };
  const result: Record<string, string> = {};
  for (const fn of fns.filter((f) => f.exported)) result[fn.name] = [...new Set(resolve(fn.name))].join(",") || "public";
  return result;
}

const files = readdirSync(SERVER).filter(
  (f) => /\.ts$/.test(f) && !f.endsWith(".test.ts") && /^"use server";/m.test(readFileSync(join(SERVER, f), "utf8"))
);
const actual = Object.assign({}, ...files.map(guardsOf)) as Record<string, string>;

describe("server action guards", () => {
  it("finds the action files", () => {
    expect(files.length).toBeGreaterThanOrEqual(9);
  });

  it("every exported action has the expected guard", () => {
    expect(actual).toEqual(EXPECTED);
  });

  it("every guarded module is a real module", () => {
    for (const g of Object.values(actual))
      for (const part of g.split(","))
        if (part.includes(":")) expect(MODULES).toContain(part.split(":")[1]);
  });

  it("only sign-in and invite acceptance are public", () => {
    const pub = Object.keys(actual).filter((k) => actual[k] === "public");
    expect(pub.filter((k) => !/sign(in|out)|reset|pincode|acceptinvite/i.test(k))).toEqual([]);
  });
});
