import { ComplianceEntityPage } from "@/components/compliance/entity-page";

export default async function ComplianceVehiclePage({ params, searchParams }: PageProps<"/[lang]/compliance/vehicles/[id]">) {
  return <ComplianceEntityPage kind="vehicles" id={(await params).id} doc={(await searchParams).doc?.toString()} />;
}
