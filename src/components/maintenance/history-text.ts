import type { WorkOrderHistoryItem } from "@/db/queries/ops";
import { fill } from "@/i18n/dictionary";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/i18n/config";
import type { MaintenanceDictionary } from "@/i18n/maintenance-dictionary";

// One line of a work order's history (the WO page and the board panel).
export function historyText(
  h: WorkOrderHistoryItem,
  mt: MaintenanceDictionary,
  workshops: { id: string; nameAr: string; nameEn: string }[],
  locale: string
) {
  if (h.kind === "created") return mt.wo.created;
  if (h.kind === "issue_added") return mt.wo.issueAdded;
  if (h.kind === "quote") return h.approval === "pending" ? mt.phase2.quoteNeedsApproval : mt.phase2.quoteSet;
  if (h.kind === "approval") return h.approval === "approved" ? mt.phase2.approvedLine : mt.phase2.rejectedLine;
  if (h.kind === "overrun") return mt.phase2.overrunLine;
  if (h.kind === "eta") return h.eta ? fill(mt.phase2.etaLine, { date: formatDate(new Date(h.eta), locale as Locale) }) : mt.phase2.etaCleared;
  if (h.to === "closed" && h.resolution && h.resolution !== "fixed") return `${mt.wo.to.closed} · ${mt.phase2.resolutions[h.resolution]}`;
  if (!h.to) return "";
  if (h.to === "repairing" && h.from === "waiting_parts") return mt.wo.partsArrived;
  if (h.to === "repairing" && h.from === "completed") return mt.wo.reopened;
  if (h.to === "assigned") {
    const w = workshops.find((x) => x.id === h.workshopId);
    return fill(mt.wo.to.assigned, { workshop: w ? (locale === "ar" ? w.nameAr : w.nameEn) : "—" });
  }
  return mt.wo.to[h.to];
}
