// The period and branch every report page reads from the URL
// (?range=4|8|12|custom&from&to&branch). Shared by the report tabs and
// the report builder, so "Customize" keeps exactly the same period.
const DAY = 86_400_000;
const RIYADH = 3 * 3_600_000;
const PRESETS = ["4", "8", "12"] as const;

type Params = Record<string, string | string[] | undefined>;

// "2026-09-01" → midnight in Riyadh, as a Date.
const parseDay = (s: unknown) => {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const ms = Date.parse(`${s}T00:00:00Z`);
  return Number.isNaN(ms) ? null : new Date(ms - RIYADH);
};
export const dayString = (d: Date) => new Date(d.getTime() + RIYADH).toISOString().slice(0, 10);

export function resolvePeriod(sp: Params, now: Date) {
  const range = typeof sp.range === "string" ? sp.range : "12";
  if (range === "custom") {
    const from = parseDay(sp.from);
    const toDay = parseDay(sp.to);
    if (from && toDay && from <= toDay) {
      return { range, from, to: new Date(Math.min(toDay.getTime() + DAY, now.getTime())) };
    }
  }
  const weeks = PRESETS.includes(range as (typeof PRESETS)[number]) ? Number(range) : 12;
  return { range: String(weeks), from: new Date(now.getTime() - weeks * 7 * DAY), to: now };
}

export type Period = ReturnType<typeof resolvePeriod>;

// The last day shown (the period end is exclusive).
export const lastDay = (p: Period) => dayString(new Date(p.to.getTime() - 1));

// "2026-07-01_2026-09-29[_ruh]" for file names.
export const fileTag = (p: Period, branch: string | null) => `${dayString(p.from)}_${lastDay(p)}${branch ? `_${branch}` : ""}`;

// The period/branch part of a link, so another report page opens on the same data.
export function periodParams(p: Period, branch: string | null) {
  const q = new URLSearchParams({ range: p.range });
  if (p.range === "custom") {
    q.set("from", dayString(p.from));
    q.set("to", lastDay(p));
  }
  if (branch) q.set("branch", branch);
  return q;
}

export const REPORT_DAY = DAY;
