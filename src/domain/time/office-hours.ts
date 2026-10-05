// Office hours (docs/ux/incidents.md): Sunday to Thursday, 08:00–17:00,
// Asia/Riyadh. Fixed in the product, not a setting. Low and medium time
// limits only count inside these hours; after hours they wait for the morning.
// Pure. Riyadh has no daylight saving (always UTC+3), so a fixed offset is exact.

export const OFFICE_HOURS = {
  timeZone: "Asia/Riyadh",
  utcOffsetMin: 180,
  days: [0, 1, 2, 3, 4], // Sunday … Thursday (Date#getUTCDay numbering)
  startMin: 8 * 60, // 08:00
  endMin: 17 * 60, // 17:00
} as const;

const MIN = 60_000;
const DAY_MIN = 24 * 60;

// Riyadh wall clock as "minutes since a Riyadh midnight" + weekday.
function local(at: Date) {
  const shifted = new Date(at.getTime() + OFFICE_HOURS.utcOffsetMin * MIN);
  return { day: shifted.getUTCDay(), minute: shifted.getUTCHours() * 60 + shifted.getUTCMinutes() + shifted.getUTCSeconds() / 60 };
}

const isWorkday = (day: number) => (OFFICE_HOURS.days as readonly number[]).includes(day);

export function isOfficeHours(at: Date = new Date()) {
  const { day, minute } = local(at);
  return isWorkday(day) && minute >= OFFICE_HOURS.startMin && minute < OFFICE_HOURS.endMin;
}

// The next moment office hours are running: `at` itself if they are now.
export function nextOfficeOpen(at: Date) {
  if (isOfficeHours(at)) return at;
  const { day, minute } = local(at);
  // Riyadh midnight of `at`'s local day, in real time.
  const midnight = at.getTime() - minute * MIN;
  for (let d = 0; d <= 7; d++) {
    const weekday = (day + d) % 7;
    if (!isWorkday(weekday)) continue;
    const open = midnight + (d * DAY_MIN + OFFICE_HOURS.startMin) * MIN;
    if (open > at.getTime()) return new Date(open);
  }
  throw new Error("No office hours in the next week");
}

// `start` plus `minutes` of office time: the clock only runs Sun–Thu 08–17.
export function addOfficeMinutes(start: Date, minutes: number) {
  let at = nextOfficeOpen(start);
  let left = minutes;
  for (;;) {
    const { minute } = local(at);
    const untilClose = OFFICE_HOURS.endMin - minute;
    if (left <= untilClose) return new Date(at.getTime() + left * MIN);
    left -= untilClose;
    at = nextOfficeOpen(new Date(at.getTime() + untilClose * MIN));
  }
}

// Office minutes between two moments (0 if `to` is before `from`).
export function officeMinutesBetween(from: Date, to: Date) {
  let total = 0;
  let at = nextOfficeOpen(from);
  while (at < to) {
    const untilClose = OFFICE_HOURS.endMin - local(at).minute;
    const end = Math.min(to.getTime(), at.getTime() + untilClose * MIN);
    total += (end - at.getTime()) / MIN;
    at = nextOfficeOpen(new Date(at.getTime() + untilClose * MIN));
  }
  return Math.round(total);
}
