import { DEPOTS, DESTINATIONS } from "@/simulator/places";
import { RIYADH_OFFSET_MS } from "@/domain/dispatch/day-plan";

// Places offered in the shipment form, per branch: its depot and destinations.
export function formPlaces(locale: string) {
  const name = (p: { nameAr: string; nameEn: string }) => (locale === "ar" ? p.nameAr : p.nameEn);
  return Object.fromEntries(
    Object.entries(DEPOTS).map(([branch, depot]) => [
      branch,
      {
        depot: { id: depot.id, name: name(depot) },
        destinations: (DESTINATIONS[branch] ?? []).map((p) => ({ id: p.id, name: name(p) })),
      },
    ])
  );
}

// Riyadh wall-clock parts of a moment, for date and time inputs.
export function riyadhParts(d: Date) {
  const iso = new Date(d.getTime() + RIYADH_OFFSET_MS).toISOString();
  return { day: iso.slice(0, 10), time: iso.slice(11, 16) };
}
