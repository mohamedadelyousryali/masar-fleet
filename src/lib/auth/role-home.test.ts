import { describe, expect, it } from "vitest";
import { roleEnum } from "@/db/schema";
import { canView } from "./permissions";
import { ROLE_HOME, afterSignIn } from "./role-home";

describe("ROLE_HOME", () => {
  it("lands every role on a module it can open", () => {
    for (const role of roleEnum.enumValues) {
      const home = ROLE_HOME[role] as Parameters<typeof canView>[1];
      expect(canView(role, home)).toBe(true);
    }
  });
});

describe("afterSignIn", () => {
  it("goes to the role's home without a deep link", () => {
    expect(afterSignIn("en", "admin")).toBe("/en/overview");
    expect(afterSignIn("ar", "dispatcher", null)).toBe("/ar/shipments");
    expect(afterSignIn("en", "finance", "")).toBe("/en/reports");
    expect(afterSignIn("en", "maintenance")).toBe("/en/maintenance");
  });

  it("follows a deep link inside the office app", () => {
    expect(afterSignIn("en", "admin", "/en/fuel?tab=open")).toBe("/en/fuel?tab=open");
    expect(afterSignIn("en", "admin", "/ar/incidents/42")).toBe("/ar/incidents/42");
  });

  it.each([
    "https://evil.example/en/overview",
    "//evil.example",
    "/\\evil.example",
    "/en//evil.example",
    "/en/\\evil.example",
    "/fr/overview",
    "/en",
    "/en/login",
    "/en/login?next=/en/overview",
    "/ar/driver",
    "/ar/driver/home",
    "javascript:alert(1)",
  ])("ignores %s", (next) => {
    expect(afterSignIn("en", "ops_manager", next)).toBe("/en/overview");
  });
});
