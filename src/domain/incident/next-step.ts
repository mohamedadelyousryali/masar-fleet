// "The system suggests the next step, a person confirms" (docs/ux/incidents.md,
// Flow 2 step 4). Reads what the incident is made of and proposes one step,
// ready to confirm in one click. It never acts by itself: nothing that takes
// a truck off the road happens automatically. Pure.
import type { AlertType, FuelVerdict, IssueCategory } from "@/db/schema";
import type { Module } from "@/lib/auth/permissions";

// Work in another module. Handing off closes the incident and links both ways.
export const HAND_OFF_TARGETS = ["work_order", "fuel_check", "trip_cover"] as const;
export type HandOffTarget = (typeof HAND_OFF_TARGETS)[number];

// The module that owns the work: the person handing off must be allowed to act there.
export const HAND_OFF_MODULE: Record<HandOffTarget, Module> = {
  work_order: "maintenance",
  fuel_check: "fuel",
  trip_cover: "shipments",
};

// Why the system suggests it, shown as one line above the button.
export type NextStepWhy =
  | { key: "fault_code"; code: string }
  | { key: "vehicle_fault"; category: IssueCategory }
  | { key: "mechanical_verdict" }
  | { key: "fuel_anomaly" }
  | { key: "trips_need_cover"; trips: number }
  | { key: "signal_lost" }
  | { key: "check_with_driver" };

export type NextStep =
  | { kind: "hand_off"; target: HandOffTarget; why: NextStepWhy }
  // A quick fix: call or message the driver, then close with a note.
  | { kind: "contact_driver"; why: NextStepWhy }
  | { kind: "none" };

export type NextStepInput = {
  alerts: { type: AlertType; data: Record<string, unknown> }[];
  fuelVerdict: FuelVerdict | null;
  hasFuelCheck: boolean;
  hasWorkOrder: boolean;
  // The vehicle's trips that haven't started yet (assigned to it, still ahead).
  upcomingTrips: number;
  hasDriver: boolean;
};

// Driver report categories that are a problem with the vehicle itself.
const VEHICLE_FAULTS: IssueCategory[] = ["tire", "engine", "brakes", "fuel_system", "accident"];

const driverReports = (alerts: NextStepInput["alerts"]) =>
  alerts.filter((a) => a.type === "driver_issue").map((a) => a.data as { category?: IssueCategory; canContinue?: boolean });

// The truck can't go on: its trips need someone else.
function stopped(input: NextStepInput) {
  return (
    input.alerts.some((a) => a.type === "sos" || a.type === "hard_impact") ||
    driverReports(input.alerts).some((d) => d.canContinue === false)
  );
}

// Every hand-off that makes sense for this incident (the "Work in another
// module" choices). The suggestion is always one of these, or a quick fix.
export function availableHandOffs(input: NextStepInput): HandOffTarget[] {
  const out: HandOffTarget[] = [];
  if (!input.hasWorkOrder) out.push("work_order");
  if (input.alerts.some((a) => a.type === "fuel_anomaly") && !input.hasFuelCheck) out.push("fuel_check");
  if (input.upcomingTrips > 0) out.push("trip_cover");
  return out;
}

// The work order's title, pre-filled from what the incident already knows.
export function workOrderTitle(
  alerts: NextStepInput["alerts"],
  categoryNames: Record<"ar" | "en", Record<IssueCategory, string>>
): { ar: string; en: string } {
  const fault = alerts.find((a) => a.type === "fault_code")?.data as { code?: string; descriptionAr?: string; descriptionEn?: string } | undefined;
  if (fault?.code) {
    return { ar: `فحص وإصلاح: ${fault.code} ${fault.descriptionAr ?? ""}`.trim(), en: `Inspect and repair: ${fault.code} ${fault.descriptionEn ?? ""}`.trim() };
  }
  const category = driverReports(alerts).find((d) => d.category)?.category;
  if (category) return { ar: `فحص وإصلاح: ${categoryNames.ar[category]}`, en: `Inspect and repair: ${categoryNames.en[category]}` };
  return { ar: "فحص وإصلاح", en: "Inspect and repair" };
}

// What the New WO form starts on when it comes from an incident: the
// system the report or fault code points to, and whether the truck can go on.
export function workOrderPrefill(alerts: NextStepInput["alerts"]) {
  const fault = alerts.find((a) => a.type === "fault_code")?.data as { code?: string; descriptionAr?: string; descriptionEn?: string } | undefined;
  const report = driverReports(alerts).find((d) => d.category);
  const down = stopped({ alerts } as NextStepInput);
  return {
    category: fault?.code ? ("engine" as IssueCategory) : (report?.category ?? null),
    canContinue: down ? false : (report?.canContinue ?? null),
    faultCode: fault?.code ? { ar: `${fault.code} ${fault.descriptionAr ?? ""}`.trim(), en: `${fault.code} ${fault.descriptionEn ?? ""}`.trim() } : null,
  };
}

export function suggestNextStep(input: NextStepInput): NextStep {
  const can = availableHandOffs(input);
  // 1. Something is wrong with the vehicle → a repair. A fault code also
  //    explains high fuel use, so it wins over a fuel check.
  if (can.includes("work_order")) {
    const fault = input.alerts.find((a) => a.type === "fault_code");
    if (fault) return { kind: "hand_off", target: "work_order", why: { key: "fault_code", code: String(fault.data.code ?? "") } };
    if (input.fuelVerdict === "mechanical") return { kind: "hand_off", target: "work_order", why: { key: "mechanical_verdict" } };
    const report = driverReports(input.alerts).find((d) => d.category && VEHICLE_FAULTS.includes(d.category));
    if (report?.category) return { kind: "hand_off", target: "work_order", why: { key: "vehicle_fault", category: report.category } };
  }
  // 2. A fuel anomaly with nothing to explain it → the fuel check.
  if (can.includes("fuel_check") && !input.fuelVerdict) return { kind: "hand_off", target: "fuel_check", why: { key: "fuel_anomaly" } };
  // 3. The truck can't go on and has trips ahead → Dispatch covers them.
  if (can.includes("trip_cover") && stopped(input)) {
    return { kind: "hand_off", target: "trip_cover", why: { key: "trips_need_cover", trips: input.upcomingTrips } };
  }
  // 4. Otherwise a person checks with the driver.
  if (!input.hasDriver) return { kind: "none" };
  const silent = input.alerts.some((a) => a.type === "tracker_offline" || a.type === "wasl_not_transmitting");
  return { kind: "contact_driver", why: { key: silent ? "signal_lost" : "check_with_driver" } };
}
