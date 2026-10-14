// The authz matrix: every office role × every module, written out by hand so a
// change to PERMISSIONS has to be made twice (here and there) on purpose.
import { describe, expect, it } from "vitest";
import { documentTypeEnum, roleEnum, type DocumentType, type Role } from "@/db/schema";
import {
  DOCUMENT_SCOPE,
  MODULES,
  PERMISSIONS,
  QUOTE_APPROVERS,
  SIDEBAR_MODULES,
  WORK_KINDS,
  accessTo,
  canAct,
  canApproveQuote,
  canHoldWork,
  canSeeDocument,
  canView,
  type Access,
  type Module,
} from "./permissions";

const ROLES = roleEnum.enumValues;
const DOC_TYPES = documentTypeEnum.enumValues;

// A = act (includes view), V = view only, - = no access.
// Columns follow MODULES order.
const COLUMNS: Module[] = [
  "overview",
  "map",
  "incidents",
  "shipments",
  "messages",
  "vehicles",
  "drivers",
  "maintenance",
  "fuel",
  "compliance",
  "reports",
  "users",
  "workspace",
];
//                                  ov map inc shp msg veh drv mnt fue cmp rep usr wsp
const MATRIX: Record<Role, string> = {
  admin: /*                    */ " A   A   A   A   A   A   A   A   A   A   A   A   A",
  ops_manager: /*              */ " A   A   A   A   A   A   A   A   A   A   A   -   -",
  dispatcher: /*               */ " -   A   A   A   A   V   V   -   -   -   -   -   -",
  maintenance: /*              */ " -   -   A   -   -   A   -   A   -   A   -   -   -",
  finance: /*                  */ " -   -   -   -   -   V   -   V   V   -   A   -   -",
};

const expected = (role: Role, module: Module): Access | null => {
  const cell = MATRIX[role].trim().split(/\s+/)[COLUMNS.indexOf(module)];
  return cell === "A" ? "act" : cell === "V" ? "view" : null;
};

describe("permissions table", () => {
  it("covers exactly the five office roles", () => {
    expect(Object.keys(PERMISSIONS).sort()).toEqual([...ROLES].sort());
    expect(ROLES).toEqual(["admin", "ops_manager", "dispatcher", "maintenance", "finance"]);
  });

  it("the matrix in this test lists every module", () => {
    expect(COLUMNS).toEqual([...MODULES]);
    for (const role of ROLES) expect(MATRIX[role].trim().split(/\s+/)).toHaveLength(MODULES.length);
  });

  it("only ever grants 'act' or 'view'", () => {
    for (const role of ROLES)
      for (const v of Object.values(PERMISSIONS[role])) expect(["act", "view"]).toContain(v);
  });
});

describe.each(ROLES)("role %s", (role) => {
  it.each(MODULES)("module %s", (module) => {
    const want = expected(role, module);
    expect(accessTo(role, module)).toBe(want);
    expect(canView(role, module)).toBe(want !== null);
    expect(canAct(role, module)).toBe(want === "act");
  });
});

describe("high-privilege modules", () => {
  it("only admin manages users and workspace settings", () => {
    for (const role of ROLES) {
      expect(canView(role, "users")).toBe(role === "admin");
      expect(canView(role, "workspace")).toBe(role === "admin");
    }
  });

  it("every role can open at least one sidebar module", () => {
    for (const role of ROLES) expect(SIDEBAR_MODULES.some((m) => canView(role, m))).toBe(true);
  });

  it("sidebar is every module except workspace, in table order", () => {
    expect(SIDEBAR_MODULES).toEqual(MODULES.filter((m) => m !== "workspace"));
  });
});

describe("quote approval", () => {
  it("admin, ops manager and finance approve; dispatcher and maintenance do not", () => {
    expect([...QUOTE_APPROVERS].sort()).toEqual(["admin", "finance", "ops_manager"]);
    const approvers = ROLES.filter(canApproveQuote);
    expect(approvers.sort()).toEqual(["admin", "finance", "ops_manager"]);
  });

  it("every approver can at least view maintenance (decideQuoteAction needs maintenance:view)", () => {
    for (const role of QUOTE_APPROVERS) expect(canView(role, "maintenance")).toBe(true);
  });

  it("maintenance acts on maintenance but can't approve its own spending", () => {
    expect(canAct("maintenance", "maintenance")).toBe(true);
    expect(canApproveQuote("maintenance")).toBe(false);
  });
});

describe("work hand-over", () => {
  const HOLDS: Record<Role, string[]> = {
    admin: ["incidents", "workOrders", "trips"],
    ops_manager: ["incidents", "workOrders", "trips"],
    dispatcher: ["incidents", "trips"],
    maintenance: ["incidents", "workOrders"],
    finance: [],
  };
  it.each(ROLES)("%s", (role) => {
    expect(WORK_KINDS.filter((k) => canHoldWork(role, k))).toEqual(HOLDS[role]);
  });
});

describe("document scope inside Compliance", () => {
  it("maintenance only sees the periodic inspection (fahas)", () => {
    expect(DOCUMENT_SCOPE).toEqual({ maintenance: ["fahas"] });
    for (const t of DOC_TYPES) expect(canSeeDocument("maintenance", t)).toBe(t === "fahas");
  });

  it("other roles see every document type", () => {
    for (const role of ROLES.filter((r) => r !== "maintenance"))
      for (const t of DOC_TYPES) expect(canSeeDocument(role, t as DocumentType)).toBe(true);
  });
});
