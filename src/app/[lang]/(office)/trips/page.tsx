import { Camera } from "lucide-react";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, tripTone } from "@/components/fleet/status-badge";
import { tripsToday } from "@/db/queries/ops";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { formatTime } from "@/lib/format";

export default async function TripsPage() {
  const [t, locale, rows] = await Promise.all([getDictionary(), getLocale(), tripsToday()]);
  const tt = t.trips;
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);
  return (
    <>
      <PageHeader title={tt.title} description={tt.subtitle} />
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b text-muted-foreground">
            <tr className="[&>th]:px-4 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">
              <th>{tt.trip}</th>
              <th>{tt.destination}</th>
              <th>{tt.window}</th>
              <th>{tt.vehicle}</th>
              <th>{tt.driver}</th>
              <th>{tt.status}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map(({ trip: tr, vehicle: v, place, driver }) => (
              <tr key={tr.id} className="[&>td]:px-4 [&>td]:py-2">
                <td>
                  <span dir="ltr" className="font-medium">
                    TR-{tr.number}
                  </span>
                  <div className="text-xs text-muted-foreground">{locale === "ar" ? tr.customerAr : tr.customerEn}</div>
                </td>
                <td>
                  {place && name(place)} · {t.branchNames[tr.branchId as keyof typeof t.branchNames]}
                </td>
                <td className="whitespace-nowrap">
                  {formatTime(tr.windowStart, locale)} – {formatTime(tr.windowEnd, locale)}
                </td>
                <td>{v ? <PlateNumber letters={v.plateLetters} number={v.plateNumber} /> : <span className="text-status-warn-foreground">{tt.unassigned}</span>}</td>
                <td className="whitespace-nowrap">{driver ? name(driver) : "—"}</td>
                <td>
                  <span className="flex items-center gap-2">
                    <StatusBadge tone={tripTone[tr.status]}>{t.tripStatus[tr.status]}</StatusBadge>
                    {tr.podPhoto && <Camera className="size-3.5 text-muted-foreground" aria-label={tt.pod} />}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
