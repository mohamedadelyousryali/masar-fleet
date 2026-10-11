import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";

// One workshop in a picker, already ranked (domain/maintenance/workshop-suggest.ts).
export type WorkshopOption = { id: string; name: string; internal: boolean; dealer?: boolean; otherBranch?: boolean; suggested?: boolean };

// "Name · Internal · Dealer · Other branch — Suggested"
export function workshopOptionLabel(
  w: WorkshopOption,
  labels: { internal: string; external: string },
  tw: MaintenanceDictionary["workshops"]
) {
  const parts = [w.name, w.internal ? labels.internal : labels.external];
  if (w.dealer) parts.push(tw.dealer);
  if (w.otherBranch) parts.push(tw.otherBranch);
  return parts.join(" · ") + (w.suggested ? ` — ${tw.suggested}` : "");
}

// Server rows → picker options, for a vehicle in `branchId`.
export function toWorkshopOptions<W extends { id: string; nameAr: string; nameEn: string; internal: boolean; dealer: boolean; branchId: string; suggested: boolean }>(
  ranked: W[],
  branchId: string,
  locale: string
): WorkshopOption[] {
  return ranked.map((w) => ({
    id: w.id,
    name: locale === "ar" ? w.nameAr : w.nameEn,
    internal: w.internal,
    dealer: w.dealer,
    otherBranch: w.branchId !== branchId,
    suggested: w.suggested,
  }));
}
