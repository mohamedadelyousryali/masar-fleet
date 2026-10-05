// Tracker / WASL silent (docs/ux/incidents.md, "Rules"), fixed in the product:
// - 15 min without a signal → the tracker counts as offline and one incident
//   opens (High when the vehicle is out on a trip, Low when parked);
// - 2 h without a signal → the vehicle is blocked from NEW trips. A trip
//   already on the road is never stopped: it finishes;
// - the signal comes back → the incident closes itself and the block lifts.
// Pure: shared by the simulator, the WASL adapter, the block rules and the engine.

export const SILENT_AFTER_MIN = 15;
export const BLOCK_NEW_TRIPS_AFTER_MIN = 120;

export const isSilent = (silentMinutes: number) => silentMinutes >= SILENT_AFTER_MIN;
export const blocksNewTrips = (silentMinutes: number) => silentMinutes >= BLOCK_NEW_TRIPS_AFTER_MIN;

// Out on a trip: a delivery in progress, or (by the tracker's last known
// position) away from the depot on the day's route.
const ON_ROUTE_PHASES = ["to_customer", "at_customer", "to_depot"];

export function isOnTrip(tripInProgress: boolean, lastPhase?: string | null) {
  return tripInProgress || (!!lastPhase && ON_ROUTE_PHASES.includes(lastPhase));
}
