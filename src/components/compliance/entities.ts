import type { complianceSnapshot } from "@/db/queries/compliance";
import type { DocumentType, Role } from "@/db/schema";
import { REQUIRED_VEHICLE_DOCS, requiredDriverDocs } from "@/domain/compliance/guide";
import { standing } from "@/domain/compliance/standing";
import { canSeeDocument } from "@/lib/auth/permissions";

// The rows of the Compliance table, and the order its "next" link follows:
// one per working vehicle or driver, the ones with missing or expired
// documents first. A role with a document scope (Maintenance: Fahas only)
// is only asked about the documents it can see.
type Snap = Awaited<ReturnType<typeof complianceSnapshot>>;
export type ComplianceKind = "vehicles" | "drivers";
export type Doc = Snap["docs"][number];

export function complianceEntities(snap: Snap, kind: ComplianceKind, role: Role) {
  const see = (types: DocumentType[]) => types.filter((t) => canSeeDocument(role, t));
  const rows =
    kind === "vehicles"
      ? snap.vehicles
          .filter((r) => r.vehicle.status !== "retired")
          .map((r) => {
            const v = r.vehicle;
            const docs = snap.docs.filter((d) => d.vehicleId === v.id);
            return { id: v.id, branchId: v.branchId, vehicle: v, driver: undefined, ...standing(see(REQUIRED_VEHICLE_DOCS), docs) };
          })
      : snap.drivers.map((r) => {
          const d = r.driver;
          const docs = snap.docs.filter((x) => x.driverId === d.id);
          return { id: d.id, branchId: d.branchId, vehicle: undefined, driver: d, ...standing(see(requiredDriverDocs(d.nationality)), docs) };
        });
  return rows.sort((a, b) => Number(a.ok) - Number(b.ok) || a.urgency - b.urgency);
}

export type ComplianceEntity = ReturnType<typeof complianceEntities>[number];
