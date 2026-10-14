import { describe, expect, it } from "vitest";
import type { Role } from "@/db/schema";
import {
  handOverCandidates,
  inviteState,
  looksLikeEmail,
  normalEmail,
  removesLastAdmin,
  totalWork,
  workToHandOver,
} from "./rules";

describe("inviteState", () => {
  const now = new Date("2026-10-14T12:00:00Z");
  it("is accepted once accepted, whatever the expiry", () => {
    expect(inviteState({ acceptedAt: now, expiresAt: new Date(0) }, now)).toBe("accepted");
  });
  it("is pending before expiry and expired at or after it", () => {
    expect(inviteState({ acceptedAt: null, expiresAt: new Date(now.getTime() + 1) }, now)).toBe("pending");
    expect(inviteState({ acceptedAt: null, expiresAt: now }, now)).toBe("expired");
  });
});

describe("emails", () => {
  it("normalizes case and whitespace", () => {
    expect(normalEmail("  Ops@Masar.SA ")).toBe("ops@masar.sa");
  });
  it.each([
    ["a@b.co", true],
    ["a@b", false],
    ["a b@c.de", false],
    ["@b.co", false],
  ])("%s → %s", (email, ok) => {
    expect(looksLikeEmail(email)).toBe(ok);
  });
});

describe("removesLastAdmin", () => {
  const admin = { role: "admin" as Role, active: true };
  it("blocks demoting or deactivating the only active admin", () => {
    expect(removesLastAdmin(admin, { role: "ops_manager", active: true }, 1)).toBe(true);
    expect(removesLastAdmin(admin, { role: "admin", active: false }, 1)).toBe(true);
  });
  it("allows it when another active admin remains", () => {
    expect(removesLastAdmin(admin, { role: "finance", active: true }, 2)).toBe(false);
  });
  it("ignores changes that keep the admin, and non-admin targets", () => {
    expect(removesLastAdmin(admin, { role: "admin", active: true }, 1)).toBe(false);
    expect(removesLastAdmin({ role: "finance", active: true }, { role: "dispatcher", active: false }, 1)).toBe(false);
    expect(removesLastAdmin({ role: "admin", active: false }, { role: "finance", active: false }, 1)).toBe(false);
  });
});

describe("work hand-over", () => {
  const work = { incidents: 2, workOrders: 1, trips: 3 };

  it("counts open work", () => {
    expect(totalWork(work)).toBe(6);
  });

  it("hands over everything on deactivation", () => {
    expect(workToHandOver(work, { role: "admin", active: false })).toEqual(["incidents", "workOrders", "trips"]);
  });

  it("hands over only what the new role can no longer act on", () => {
    expect(workToHandOver(work, { role: "dispatcher", active: true })).toEqual(["workOrders"]);
    expect(workToHandOver(work, { role: "maintenance", active: true })).toEqual(["trips"]);
    expect(workToHandOver(work, { role: "finance", active: true })).toEqual(["incidents", "workOrders", "trips"]);
    expect(workToHandOver(work, { role: "ops_manager", active: true })).toEqual([]);
  });

  it("skips kinds with no open work", () => {
    expect(workToHandOver({ incidents: 0, workOrders: 0, trips: 1 }, { role: "maintenance", active: true })).toEqual(["trips"]);
  });

  it("offers active users who can hold every kind, Ops Manager first, never the person", () => {
    const users = [
      { id: "fin", role: "finance" as Role, active: true },
      { id: "adm", role: "admin" as Role, active: true },
      { id: "dsp", role: "dispatcher" as Role, active: true },
      { id: "ops-off", role: "ops_manager" as Role, active: false },
      { id: "ops", role: "ops_manager" as Role, active: true },
      { id: "mnt", role: "maintenance" as Role, active: true },
    ];
    expect(handOverCandidates(users, "x", ["incidents"]).map((u) => u.id)).toEqual(["ops", "adm", "dsp", "mnt"]);
    expect(handOverCandidates(users, "x", ["trips"]).map((u) => u.id)).toEqual(["ops", "adm", "dsp"]);
    expect(handOverCandidates(users, "ops", ["workOrders", "trips"]).map((u) => u.id)).toEqual(["adm"]);
  });
});
