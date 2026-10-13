import { ComplianceEntityPage } from "@/components/compliance/entity-page";

export default async function ComplianceVehiclePage({ params }: PageProps<"/[lang]/compliance/vehicles/[id]">) {
  return <ComplianceEntityPage kind="vehicles" id={(await params).id} />;
}
