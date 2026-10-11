// Preventive maintenance (Features.md §7): service by km or by time,
// whichever comes first. Pure: no database here.
//
// A schedule is a template per vehicle type. "Last done" isn't stored
// separately: it's the latest completed work order whose title is this
// service's title. The one-click button creates exactly that title, so the
// work order itself is the service record (no extra table needed).
import type { Vehicle } from "@/db/schema";

export type VehicleType = Vehicle["type"];

// What a preventive order should cost: the sum of its services' standard prices.
export function standardPrice(keys: readonly string[] | null | undefined) {
  return (keys ?? []).reduce((sum, k) => sum + (SERVICES.find((x) => x.key === k)?.stdSar ?? 0), 0);
}
export type ServiceKey = "oil" | "tires" | "brakes" | "cooling";

export type ServiceTemplate = {
  key: ServiceKey;
  titleAr: string;
  titleEn: string;
  // null = this service is time-based only
  km: Record<VehicleType, number> | null;
  days: number;
  // Saudi summers are hard on cooling systems and batteries (🇸🇦 heat-aware).
  heat?: boolean;
  // Issue category used when the engine raises a "service overdue" issue.
  category: "engine" | "tire" | "brakes" | "other";
  // Standard price (SAR). A preventive quote at or under it needs no approval.
  stdSar: number;
};

export const SERVICES: ServiceTemplate[] = [
  {
    key: "oil",
    titleAr: "صيانة دورية: تغيير الزيت والفلتر",
    titleEn: "Scheduled service: oil & filter change",
    km: { heavy_truck: 25_000, light_truck: 10_000, van: 10_000, pickup: 10_000 },
    days: 180,
    category: "engine",
    stdSar: 450,
  },
  {
    key: "tires",
    titleAr: "صيانة دورية: تدوير وفحص الإطارات",
    titleEn: "Scheduled service: tire rotation & check",
    km: { heavy_truck: 40_000, light_truck: 20_000, van: 20_000, pickup: 20_000 },
    days: 365,
    category: "tire",
    stdSar: 300,
  },
  {
    key: "brakes",
    titleAr: "صيانة دورية: فحص الفرامل",
    titleEn: "Scheduled service: brake inspection",
    km: { heavy_truck: 50_000, light_truck: 30_000, van: 30_000, pickup: 30_000 },
    days: 365,
    category: "brakes",
    stdSar: 600,
  },
  {
    key: "cooling",
    titleAr: "صيانة دورية: التكييف والتبريد والبطارية",
    titleEn: "Scheduled service: AC, coolant & battery",
    km: null,
    days: 180,
    heat: true,
    category: "other",
    stdSar: 500,
  },
];

export const serviceByKey = (key: string) => SERVICES.find((s) => s.key === key) ?? null;

// Which service (if any) a work order is, by its title in either language.
export function serviceOfTitle(titleAr: string, titleEn: string): ServiceKey | null {
  return SERVICES.find((s) => s.titleEn === titleEn || s.titleAr === titleAr)?.key ?? null;
}

export type DueState = "ok" | "due_soon" | "overdue";

export type ServiceStatus = {
  state: DueState;
  kmLeft: number | null; // negative = overdue by that many km
  daysLeft: number; // negative = overdue by that many days
  // Which limit decides: the one that runs out first.
  by: "km" | "days";
};

export function serviceStatus(input: {
  template: ServiceTemplate;
  type: VehicleType;
  kmSince: number;
  daysSince: number;
  soonKm: number;
  soonDays: number;
}): ServiceStatus {
  const intervalKm = input.template.km?.[input.type] ?? null;
  const kmLeft = intervalKm === null ? null : Math.round(intervalKm - input.kmSince);
  const daysLeft = Math.floor(input.template.days - input.daysSince);
  const overdue = daysLeft < 0 || (kmLeft !== null && kmLeft < 0);
  const soon = daysLeft <= input.soonDays || (kmLeft !== null && kmLeft <= input.soonKm);
  // Compare in "share of the interval left", so km and days are comparable.
  const kmShare = kmLeft === null || intervalKm === null ? Infinity : kmLeft / intervalKm;
  const dayShare = daysLeft / input.template.days;
  return {
    state: overdue ? "overdue" : soon ? "due_soon" : "ok",
    kmLeft,
    daysLeft,
    by: kmShare < dayShare ? "km" : "days",
  };
}

// Odometer at a moment in time, from the readings we have (fuel fill-ups
// record the odometer). Before the first reading we extrapolate backwards at
// the vehicle's average daily distance.
export function odometerAt(
  readings: { at: Date; odometerKm: number }[], // sorted by time
  at: Date,
  fallbackKm: number
) {
  if (!readings.length) return fallbackKm;
  let last: { at: Date; odometerKm: number } | null = null;
  for (const r of readings) {
    if (r.at <= at) last = r;
    else break;
  }
  if (last) return last.odometerKm;
  const first = readings[0];
  const lastReading = readings[readings.length - 1];
  const spanDays = (lastReading.at.getTime() - first.at.getTime()) / 86_400_000;
  const perDay = spanDays > 0 ? (lastReading.odometerKm - first.odometerKm) / spanDays : 0;
  const daysBefore = (first.at.getTime() - at.getTime()) / 86_400_000;
  return Math.max(0, Math.round(first.odometerKm - perDay * daysBefore));
}

