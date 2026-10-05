import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { ShipmentForm } from "@/components/shipments/shipment-form";
import { NoAccess } from "@/components/fleet/no-access";
import { branchOptions } from "@/db/queries/branches";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { getCurrentUser } from "@/lib/session";
import { pageAccess } from "@/lib/auth/guard";
import { canAct } from "@/lib/auth/permissions";
import { requestNow } from "@/lib/format";
import { formPlaces, riyadhParts } from "../form-data";

// New shipment: pickup defaults to the branch depot. Once created it shows
// up under "Needs a vehicle" with suggested routes.
export default async function NewShipmentPage() {
  const gate = await pageAccess("shipments", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, user] = await Promise.all([getDictionary(), getLocale(), getCurrentUser()]);
  if (!user || !canAct(user.role, "shipments")) return <NoAccess />;
  const branches = await branchOptions(locale);
  const places = formPlaces(locale);
  const now = new Date(requestNow());
  const start = riyadhParts(new Date(now.getTime() + 60 * 60_000));
  const end = riyadhParts(new Date(now.getTime() + 4 * 60 * 60_000));
  const branchId = branches.find((b) => b.value === user.branchId && places[b.value])?.value ?? branches.find((b) => places[b.value])?.value ?? "ruh";
  const ts = t.shipments;

  return (
    <>
      <Link href={`/${locale}/shipments`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4 rtl:rotate-180" />
        {ts.detail.back}
      </Link>
      <PageHeader title={ts.form.title} description={ts.form.subtitle} />
      <Card className="max-w-3xl">
        <CardContent>
          <ShipmentForm
            mode="create"
            initial={{
              branchId,
              customer: "",
              customerRef: "",
              pickupId: "",
              destinationId: "",
              addressNote: "",
              day: start.day,
              from: start.time,
              // Same day only: a window that would run past midnight stops at 23:00.
              to: end.day === start.day ? end.time : "23:00",
              weightKg: "",
              cargo: "",
              recipientName: "",
              recipientPhone: "",
            }}
            places={places}
            branches={branches.filter((b) => places[b.value])}
            locale={locale}
            t={ts}
          />
        </CardContent>
      </Card>
    </>
  );
}
