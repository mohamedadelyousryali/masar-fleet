import { notFound, redirect } from "next/navigation";
import { NoAccess } from "@/components/molecules/no-access";
import { getDocument } from "@/db/queries/compliance";
import { getLocale } from "@/i18n/dictionary";
import { canSeeDocument } from "@/lib/auth/permissions";
import { pageAccess } from "@/lib/auth/guard";

// A document lives on its vehicle's or driver's page, in its own tab. Old
// links (notifications, profiles) land there.
export default async function DocumentPage({ params }: PageProps<"/[lang]/compliance/documents/[id]">) {
  const locale = await getLocale();
  const gate = await pageAccess("compliance", locale);
  if (!gate) return <NoAccess />;
  const doc = await getDocument((await params).id);
  if (!doc) notFound();
  if (!canSeeDocument(gate.user.role, doc.type)) return <NoAccess />;
  const owner = doc.vehicleId ? `vehicles/${doc.vehicleId}` : `drivers/${doc.driverId}`;
  redirect(`/${locale}/compliance/${owner}?doc=${doc.type}`);
}
