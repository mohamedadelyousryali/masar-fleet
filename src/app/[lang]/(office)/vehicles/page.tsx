import Link from "next/link";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, expiryTone, vehicleStatusTone } from "@/components/fleet/status-badge";
import { listVehicles } from "@/db/queries/fleet";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatHijri, formatNumber } from "@/lib/format";
import { DataTable } from "@/components/ui/data-table";
import { matches, pageSize, paginate, param, plateSearchText } from "@/domain/list/query";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { branchOptions } from "@/db/queries/branches";

const STATUSES = ["active", "in_maintenance", "blocked", "out_of_service"] as const;
const DOCS = ["expired", "expiring", "valid"] as const;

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
  const docs = param(sp, "docs");
  const filtered = all.filter((v) => {
    if (status && v.status !== status) return false;
    if (branch && v.branchId !== branch) return false;
    // "Valid" means no document needs attention (the worst one is fine or there is none).
    if (docs && (v.worstDoc?.status ?? "valid") !== docs) return false;
    return matches(q, v.make, v.model, `${v.make} ${v.model}`, v.driver?.nameAr, v.driver?.nameEn, ...plateSearchText(v.plateLetters, v.plateNumber));
  });
  const size = pageSize(param(sp, "size"));
  const p = paginate(filtered, param(sp, "page"), size);
  const n = (x: number) => formatNumber(x, locale);
  const th = "[&>th]:px-3 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium [&>th]:whitespace-nowrap";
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
            { key: "docs", label: tv.docs, options: DOCS.map((d) => ({ value: d, label: t.expiry[d] })) },
          ]}
        >
          <table className="w-full text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr className={th}>
                <th>{tv.plate}</th>
                <th>{tv.vehicle}</th>
                <th>{tv.status}</th>
                <th>{tv.driver}</th>
                <th>{tv.branch}</th>
                <th>{tv.odometer}</th>
                <th>{tv.documents}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {vehicles.map((v) => (
                <tr key={v.id} className={tdc}>
                  <td>
                    <Link href={`/${locale}/vehicles/${v.id}`}>
                      <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                    </Link>
                  </td>
                  <td>
                    <Link href={`/${locale}/vehicles/${v.id}`} className="font-medium hover:underline">
                      {v.make} {v.model}
                    </Link>
                    <span className="ms-2 text-muted-foreground">
                      {t.vehicleType[v.type]} · {formatNumber(v.year, locale).replace(/[٬,]/g, "")}
                    </span>
                  </td>
                  <td>
                    <StatusBadge tone={vehicleStatusTone[v.status]}>{t.vehicleStatus[v.status]}</StatusBadge>
                  </td>
                  <td>
                    {v.driver ? (
                      locale === "ar" ? v.driver.nameAr : v.driver.nameEn
                    ) : (
                      <span className="text-muted-foreground">{tv.unassigned}</span>
                    )}
                  </td>
                  <td>{locale === "ar" ? v.branch.nameAr : v.branch.nameEn}</td>
                  <td className="tabular-nums">
                    {n(v.odometerKm)} {tv.km}
                  </td>
                  <td>
                    {v.worstDoc ? (
                      <span className="inline-flex items-center gap-2">
                        <StatusBadge tone={expiryTone[v.worstDoc.status]}>{t.documentType[v.worstDoc.type]}</StatusBadge>
                        {/* Gregorian + Hijri: many Saudi documents carry Hijri dates */}
                        <span className="text-xs text-muted-foreground" title={formatHijri(v.worstDoc.expiresAt, locale)}>
                          {formatDate(v.worstDoc.expiresAt, locale)}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">{tv.allValid}</span>
                    )}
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
