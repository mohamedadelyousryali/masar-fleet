// Which workshop to book a vehicle into (docs/ux/maintenance-cycle.md, 2):
// a dealer that services the vehicle's make first, then the vehicle's own
// branch (internal before external), then the rest. The first one is shown
// as "Suggested" when it is a dealer match or in the same branch.
type Ranked = { branchId: string; internal: boolean; dealer: boolean; brands: string[] | null };

const norm = (x: string) => x.trim().toLowerCase();

export const servicesMake = (w: Pick<Ranked, "dealer" | "brands">, make: string) =>
  w.dealer && !!make.trim() && (w.brands ?? []).some((b) => norm(b) === norm(make));

export function rankWorkshops<W extends Ranked>(workshops: W[], vehicle: { make: string; branchId: string }) {
  const score = (w: W) =>
    (servicesMake(w, vehicle.make) ? 0 : w.branchId === vehicle.branchId ? 1 : 2) * 2 + (w.internal ? 0 : 1);
  const sorted = workshops.map((w, i) => ({ w, i, s: score(w) })).sort((a, b) => a.s - b.s || a.i - b.i);
  return sorted.map(({ w, s }, i) => ({ ...w, suggested: i === 0 && s < 4 }));
}
