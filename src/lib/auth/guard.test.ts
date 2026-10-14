// The server-side guard on top of the permissions table: requireAccess() for
// server actions, pageAccess() for office pages. Session, headers and redirect
// are mocked; the permissions table is the real one.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { roleEnum, type Role } from "@/db/schema";

const session = vi.hoisted(() => ({ user: null as null | { id: string; role: Role; active: boolean } }));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-masar-path": "/en/fuel?tab=open" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/lib/session", () => ({
  getCurrentUser: async () => session.user,
  getCurrentDriver: async () => null,
  requireUser: async () => {
    if (!session.user) throw new Error("Not signed in");
    return session.user;
  },
}));

const { pageAccess, requireAccess, requireDriverPage } = await import("./guard");
const { MODULES, accessTo } = await import("./permissions");

const ROLES = roleEnum.enumValues;
const signIn = (role: Role) => (session.user = { id: `u-${role}`, role, active: true });

beforeEach(() => {
  session.user = null;
});

describe("requireAccess", () => {
  it("refuses an anonymous caller for every module", async () => {
    for (const m of MODULES) {
      await expect(requireAccess(m)).rejects.toThrow("Not signed in");
      await expect(requireAccess(m, "view")).rejects.toThrow("Not signed in");
    }
  });

  describe.each(ROLES)("as %s", (role) => {
    it.each(MODULES)("%s", async (module) => {
      signIn(role);
      const access = accessTo(role, module);
      // "act" (the default level) needs act; "view" needs any access.
      if (access === "act") await expect(requireAccess(module)).resolves.toMatchObject({ role });
      else await expect(requireAccess(module)).rejects.toThrow("Not allowed");
      if (access) await expect(requireAccess(module, "view")).resolves.toMatchObject({ role });
      else await expect(requireAccess(module, "view")).rejects.toThrow("Not allowed");
    });
  });
});

describe("pageAccess", () => {
  it("sends an anonymous visitor to sign in, keeping the deep link", async () => {
    await expect(pageAccess("fuel", "en")).rejects.toThrow(
      `REDIRECT /en/login?next=${encodeURIComponent("/en/fuel?tab=open")}`
    );
  });

  describe.each(ROLES)("as %s", (role) => {
    it.each(MODULES)("%s", async (module) => {
      signIn(role);
      const access = accessTo(role, module);
      const got = await pageAccess(module, "en");
      if (!access) expect(got).toBeNull();
      else expect(got).toMatchObject({ access, canAct: access === "act", user: { role } });
    });
  });
});

describe("requireDriverPage", () => {
  it("sends a visitor without a driver session to the driver sign-in", async () => {
    signIn("admin"); // an office session is not a driver session
    await expect(requireDriverPage("ar")).rejects.toThrow(/^REDIRECT \/ar\/driver\/login\?next=/);
  });
});
