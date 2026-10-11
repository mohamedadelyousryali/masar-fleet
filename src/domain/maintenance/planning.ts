// Preventive planning: the day the system suggests for a due service. The
// supervisor accepts it or picks another; nothing is booked on its own.
// Pure: days are Riyadh calendar days as "YYYY-MM-DD".

export const riyadhDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });

// 08:00 Riyadh (05:00 UTC) on that day: when the driver is told to be there.
export const bookingTime = (day: string) => new Date(`${day}T05:00:00Z`);

const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
// Workshops are closed on Friday.
const isFriday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay() === 5;

export type PlanLoad = {
  tripDays: Set<string>; // days this vehicle has a shipment
  workshopBooked: Map<string, number>; // bookings at the workshop per day
  branchOffRoad: Map<string, number>; // branch vehicles in the workshop per day
};

// The earliest day (so before the due date whenever possible) on which the
// vehicle has no shipment, the workshop has room and the branch keeps
// enough vehicles on the road. Nothing fits in the horizon → the first
// working day.
export function suggestDay(
  input: { from: string; load: PlanLoad; capacity: number; maxOffRoad: number },
  horizon = 21
): string {
  const { from, load, capacity, maxOffRoad } = input;
  const fits = (day: string) =>
    !isFriday(day) &&
    !load.tripDays.has(day) &&
    (load.workshopBooked.get(day) ?? 0) < capacity &&
    (load.branchOffRoad.get(day) ?? 0) < maxOffRoad;
  let firstWorking: string | null = null;
  for (let i = 0; i < horizon; i++) {
    const day = addDays(from, i);
    if (!firstWorking && !isFriday(day)) firstWorking = day;
    if (fits(day)) return day;
  }
  return firstWorking ?? from;
}

// Count a booking so the next suggestion sees it.
export function reserve(load: Pick<PlanLoad, "workshopBooked" | "branchOffRoad">, day: string) {
  load.workshopBooked.set(day, (load.workshopBooked.get(day) ?? 0) + 1);
  load.branchOffRoad.set(day, (load.branchOffRoad.get(day) ?? 0) + 1);
}

export { addDays as addPlanDays };
