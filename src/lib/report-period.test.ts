import { describe, expect, it } from "vitest";
import { REPORT_DAY, dayString, fileTag, lastDay, periodParams, resolvePeriod } from "./report-period";

const now = new Date("2026-10-14T09:00:00Z"); // 12:00 in Riyadh

describe("dayString", () => {
  it("uses the Riyadh calendar day", () => {
    expect(dayString(new Date("2026-10-13T21:30:00Z"))).toBe("2026-10-14"); // 00:30 Riyadh
    expect(dayString(new Date("2026-10-13T20:59:00Z"))).toBe("2026-10-13");
  });
});

describe("resolvePeriod", () => {
  it("defaults to the last 12 weeks", () => {
    const p = resolvePeriod({}, now);
    expect(p.range).toBe("12");
    expect(p.to).toEqual(now);
    expect(now.getTime() - p.from.getTime()).toBe(12 * 7 * REPORT_DAY);
  });

  it("accepts the 4 and 8 week presets and falls back to 12 otherwise", () => {
    expect(resolvePeriod({ range: "4" }, now).range).toBe("4");
    expect(resolvePeriod({ range: "8" }, now).range).toBe("8");
    expect(resolvePeriod({ range: "52" }, now).range).toBe("12");
    expect(resolvePeriod({ range: ["4", "8"] }, now).range).toBe("12");
  });

  it("reads a custom period as whole Riyadh days, ending no later than now", () => {
    const p = resolvePeriod({ range: "custom", from: "2026-09-01", to: "2026-09-30" }, now);
    expect(p.range).toBe("custom");
    expect(p.from.toISOString()).toBe("2026-08-31T21:00:00.000Z");
    expect(p.to.toISOString()).toBe("2026-09-30T21:00:00.000Z");
    expect(lastDay(p)).toBe("2026-09-30");
    expect(fileTag(p, null)).toBe("2026-09-01_2026-09-30");
    expect(fileTag(p, "ruh")).toBe("2026-09-01_2026-09-30_ruh");

    const today = resolvePeriod({ range: "custom", from: "2026-10-01", to: "2026-10-14" }, now);
    expect(today.to).toEqual(now);
  });

  it.each([
    { from: "2026-09-30", to: "2026-09-01" },
    { from: "2026-9-1", to: "2026-09-30" },
    { from: "nope", to: "2026-09-30" },
    { to: "2026-09-30" },
  ])("falls back to 12 weeks for a bad custom period %o", (sp) => {
    expect(resolvePeriod({ range: "custom", ...sp }, now).range).toBe("12");
  });
});

describe("periodParams", () => {
  it("keeps the custom days and branch for links", () => {
    const p = resolvePeriod({ range: "custom", from: "2026-09-01", to: "2026-09-30" }, now);
    expect(periodParams(p, "ruh").toString()).toBe("range=custom&from=2026-09-01&to=2026-09-30&branch=ruh");
    expect(periodParams(resolvePeriod({ range: "4" }, now), null).toString()).toBe("range=4");
  });
});
