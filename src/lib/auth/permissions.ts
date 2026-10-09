// Who may open and who may change each module: the one permissions table
// (docs/ux/sign-in-and-roles.md, "Roles"). The sidebar, every office page and
// every server action read it, so a role can never do on the server what the
// UI doesn't offer it. Pure: no database, safe to import anywhere.
import type { DocumentType, Role } from "@/db/schema";

// Sidebar order, the same for everyone. Roles only hide items, never reorder them.
export const MODULES = [
  "overview",
  "map",
  "incidents",
  "shipments", // Dispatch and Trips merged (docs/ux/shipments.md)
  "messages",
  "vehicles",
  "drivers",
  "maintenance",
  "fuel",
  "compliance",
  "reports",
  "users", // office users, invites, roles (sidebar item "Users")
  "workspace", // Settings → Workspace: alert rules, branches (no sidebar item)
] as const;
export type Module = (typeof MODULES)[number];

// Modules reached from the sidebar. Workspace settings open from the name
// menu (Settings), whose Account part everyone has.
export const SIDEBAR_MODULES: readonly Module[] = MODULES.filter((m) => m !== "workspace");

// "act" includes "view".
export type Access = "act" | "view";

const all = (except: Module[] = []) =>
  Object.fromEntries(MODULES.filter((m) => !except.includes(m)).map((m) => [m, "act"])) as Partial<Record<Module, Access>>;

export const PERMISSIONS: Record<Role, Partial<Record<Module, Access>>> = {
  // All of them.
  admin: all(),
  // Everything but users and workspace settings. Ops covers anyone who is absent.
  ops_manager: all(["users", "workspace"]),
  dispatcher: {
    map: "act",
    incidents: "act",
    shipments: "act",
    messages: "act",
    vehicles: "view",
    drivers: "view",
  },
  // No Reports: its numbers are on its own page.
  maintenance: {
    incidents: "act",
    vehicles: "act",
    maintenance: "act",
    compliance: "act", // only its own documents, see DOCUMENT_SCOPE
  },
  // No role in the fuel verdict: Ops decides, Finance sees the results.
  finance: {
    vehicles: "view",
    maintenance: "view", // maintenance costs
    fuel: "view",
    reports: "act",
  },
};

export function accessTo(role: Role, module: Module): Access | null {
  return PERMISSIONS[role][module] ?? null;
}

export const canView = (role: Role, module: Module) => accessTo(role, module) !== null;
export const canAct = (role: Role, module: Module) => accessTo(role, module) === "act";

// Who answers a workshop quote above the approval limit (Settings → Alert
// rules). Not Maintenance: it doesn't sign off its own spending.
export const QUOTE_APPROVERS: readonly Role[] = ["admin", "ops_manager", "finance"];
export const canApproveQuote = (role: Role) => QUOTE_APPROVERS.includes(role);

// Open work a person can hold, and the module a role must be able to act on
// to take it over (Users → change role / deactivate → hand-over).
export const WORK_MODULE = { incidents: "incidents", workOrders: "maintenance", trips: "shipments" } as const satisfies Record<string, Module>;
export type WorkKind = keyof typeof WORK_MODULE;
export const WORK_KINDS = Object.keys(WORK_MODULE) as WorkKind[];
export const canHoldWork = (role: Role, kind: WorkKind) => canAct(role, WORK_MODULE[kind]);

// Inside Compliance, Maintenance only sees (and renews) the periodic
// inspection. Roles not listed see every document type.
export const DOCUMENT_SCOPE: Partial<Record<Role, DocumentType[]>> = {
  maintenance: ["fahas"],
};

export function canSeeDocument(role: Role, type: DocumentType) {
  const scope = DOCUMENT_SCOPE[role];
  return !scope || scope.includes(type);
}
