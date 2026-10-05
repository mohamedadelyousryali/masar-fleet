import { Camera } from "lucide-react";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, tripTone } from "@/components/fleet/status-badge";
import { tripsToday } from "@/db/queries/ops";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { formatTime, requestNow } from "@/lib/format";
import { ListShell } from "@/components/fleet/list-shell";
import { listText } from "@/components/fleet/list-labels";
import { matches, paginate, param, plateSearchText } from "@/domain/list/query";
import { NoAccess } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { branchOptions } from "@/db/queries/branches";

const STATUSES = ["planned", "assigned", "in_progress", "delivered", "failed", "cancelled"] as const;

export default async function TripsPage({ searchParams }: PageProps<"/[lang]/trips">) {
  const gate = await pageAccess("trips", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, all, sp] = await Promise.all([getDictionary(), getLocale(), tripsToday(), searchParams]);
  // Branches come from the database, so one added in Settings shows up here too.
  const branchOpts = await branchOptions(locale);
  const branchLabel = (id: string) => branchOpts.find((b) => b.value === id)?.label ?? id;
  const tt = t.trips;
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);

  // "Unassigned" is what a dispatcher looks for first, so it's its own status option.
  const q = param(sp, "q");
  const status = param(sp, "status");
  const branch = param(sp, "branch");
  // "Late": not delivered yet and the customer's window has closed (Dispatch links here).
  const now = requestNow();
  const isLate = (tr: (typeof all)[number]["trip"]) =>
    (tr.status === "planned" || tr.status === "assigned" || tr.status === "in_progress") && tr.windowEnd.getTime() < now;
  const filtered = all.filter(({ trip: tr, vehicle: v, driver }) => {
    if (status === "unassigned" ? tr.vehicleId : status === "late" ? !isLate(tr) : status && tr.status !== status) return false;
    if (branch && tr.branchId !== branch) return false;
    return matches(
      q,
      `TR-${tr.number}`,
      tr.customerAr,
      tr.customerEn,
      driver?.nameAr,
      driver?.nameEn,
      ...(v ? plateSearchText(v.plateLetters, v.plateNumber) : [])
    );
  });
  const p = paginate(filtered, param(sp, "page"));
  const rows = p.rows;

  return (
    <>
      <PageHeader title={tt.title} description={tt.subtitle} />
      <ListShell
        {...listText(t, locale, p, tt.searchHint)}
        filters={[
          {
            key: "status",
            label: tt.status,
            options: [{ value: "unassigned", label: tt.unassigned }, { value: "late", label: tt.late }, ...STATUSES.map((st) => ({ value: st, label: t.tripStatus[st] }))],
          },
          {
            key: "branch",
            label: tt.branch,
            options: branchOpts,
          },
        ]}
      >
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="sticky top-0 border-b bg-card text-muted-foreground">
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
                    {place && name(place)} · {branchLabel(tr.branchId)}
                  </td>
                  <td className="whitespace-nowrap">
                    {formatTime(tr.windowStart, locale)} – {formatTime(tr.windowEnd, locale)}
                  </td>
                  <td>
                    {v ? (
                      <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                    ) : (
                      <span className="text-status-warn-foreground">{tt.unassigned}</span>
                    )}
                  </td>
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
      </ListShell>
    </>
  );
}
