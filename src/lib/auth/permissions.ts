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
  "dispatch",
  "trips",
  "messages",
  "vehicles",
  "drivers",
  "maintenance",
  "fuel",
  "compliance",
  "reports",
  "settings", // workspace settings + users
] as const;
export type Module = (typeof MODULES)[number];

// "act" includes "view".
export type Access = "act" | "view";

const all = (except: Module[] = []) =>
  Object.fromEntries(MODULES.filter((m) => !except.includes(m)).map((m) => [m, "act"])) as Partial<Record<Module, Access>>;

export const PERMISSIONS: Record<Role, Partial<Record<Module, Access>>> = {
  // 13 modules, all of them.
  admin: all(),
  // 12: everything but workspace settings. Ops covers anyone who is absent.
  ops_manager: all(["settings"]),
  dispatcher: {
    map: "act",
    incidents: "act",
    dispatch: "act",
    trips: "act",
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

// Inside Compliance, Maintenance only sees (and renews) the periodic
// inspection. Roles not listed see every document type.
export const DOCUMENT_SCOPE: Partial<Record<Role, DocumentType[]>> = {
  maintenance: ["fahas"],
};

export function canSeeDocument(role: Role, type: DocumentType) {
  const scope = DOCUMENT_SCOPE[role];
  return !scope || scope.includes(type);
}
