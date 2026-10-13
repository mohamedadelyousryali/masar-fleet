import { ComplianceEntityPage } from "@/components/compliance/entity-page";

export default async function ComplianceDriverPage({ params, searchParams }: PageProps<"/[lang]/compliance/drivers/[id]">) {
  return <ComplianceEntityPage kind="drivers" id={(await params).id} doc={(await searchParams).doc?.toString()} />;
}
