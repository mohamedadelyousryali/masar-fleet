import Link from "next/link";
import { PageHeader } from "@/components/organisms/page-header";
import { PlateNumber } from "@/components/atoms/plate-number";
import { Badge } from "@/components/atoms/badge";
import { vehicleStatusTone } from "@/components/fleet/status-tone";
import { listVehicles } from "@/db/queries/fleet";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DataTable } from "@/components/organisms/data-table";
import { matches, pageSize, paginate, param, plateSearchText } from "@/domain/list/query";
import { NoAccess, ViewOnlyNote } from "@/components/molecules/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { branchOptions } from "@/db/queries/branches";

const STATUSES = ["active", "in_maintenance", "blocked", "out_of_service"] as const;

export default async function VehiclesPage({ searchParams }: PageProps<"/[lang]/vehicles">) {
  const gate = await pageAccess("vehicles", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, all, sp] = await Promise.all([getDictionary(), getLocale(), listVehicles(), searchParams]);
  // Branches come from the database, so one added in Settings shows up here too.
  const branchOpts = await branchOptions(locale);
  const tv = t.vehicles;

  const q = param(sp, "q");
  const status = param(sp, "status");
  const branch = param(sp, "branch");
  const filtered = all.filter((v) => {
    if (status && v.status !== status) return false;
    if (branch && v.branchId !== branch) return false;
    return matches(q, v.make, v.model, `${v.make} ${v.model}`, v.driver?.nameAr, v.driver?.nameEn, ...plateSearchText(v.plateLetters, v.plateNumber));
  });
  const size = pageSize(param(sp, "size"));
  const p = paginate(filtered, param(sp, "page"), size);
  const n = (x: number) => formatNumber(x, locale);
  const th = "[&>th]:px-3 [&>th]:py-3 [&>th]:text-start [&>th]:text-body-strong [&>th]:whitespace-nowrap";
  const tdc = "[&>td]:px-3 [&>td]:py-3 [&>td]:whitespace-nowrap";
  const vehicles = p.rows;

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={tv.title} />
      {!gate.canAct && <ViewOnlyNote />}
      <div className="flex min-h-0 flex-1 flex-col">
        <DataTable
          summary={fill(t.list.showing, { from: n(p.from), to: n(p.to), total: n(p.total) })}
          page={p.page}
          pages={p.pages}
          size={size}
          empty={p.total === 0}
          labels={{ ...t.list, search: tv.searchHint }}
          filters={[
            { key: "status", label: tv.status, options: STATUSES.map((st) => ({ value: st, label: t.vehicleStatus[st] })) },
            { key: "branch", label: tv.branch, options: branchOpts },
          ]}
        >
          <table className="w-full text-body">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr className={th}>
                <th>{tv.plate}</th>
                <th>{tv.vehicle}</th>
                <th>{tv.status}</th>
                <th>{tv.driver}</th>
                <th>{tv.branch}</th>
                <th>{tv.odometer}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {vehicles.map((v) => (
                // The whole row opens the vehicle: one link stretched over the row.
                <tr key={v.id} className={cn(tdc, "relative cursor-pointer transition-colors hover:bg-neutral-subtle/50 has-[a:focus-visible]:bg-neutral-subtle/50")}>
                  <td>
                    <PlateNumber letters={v.plateLetters} number={v.plateNumber} row={locale} />
                  </td>
                  <td>
                    <Link href={`/${locale}/vehicles/${v.id}`} prefetch={false} className="font-medium outline-none after:absolute after:inset-0">
                      {v.make} {v.model}
                    </Link>
                    <span className="ms-2 text-tertiary">
                      {t.vehicleType[v.type]} · {formatNumber(v.year, locale).replace(/[٬,]/g, "")}
                    </span>
                  </td>
                  <td>
                    <Badge dot tone={vehicleStatusTone[v.status]}>{t.vehicleStatus[v.status]}</Badge>
                  </td>
                  <td>
                    {v.driver ? (
                      locale === "ar" ? v.driver.nameAr : v.driver.nameEn
                    ) : (
                      <span className="text-tertiary">{tv.unassigned}</span>
                    )}
                  </td>
                  <td>{locale === "ar" ? v.branch.nameAr : v.branch.nameEn}</td>
                  <td className="tabular-nums">
                    {n(v.odometerKm)} {tv.km}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTable>
      </div>
    </div>
  );
}
