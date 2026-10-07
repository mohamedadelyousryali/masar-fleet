import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, expiryTone, vehicleStatusTone } from "@/components/fleet/status-badge";
import { listVehicles } from "@/db/queries/fleet";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatDate, formatHijri, formatNumber } from "@/lib/format";
import { ListShell } from "@/components/fleet/list-shell";
import { listText } from "@/components/fleet/list-labels";
import { matches, paginate, param, plateSearchText } from "@/domain/list/query";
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
  const p = paginate(filtered, param(sp, "page"));
  const vehicles = p.rows;

  return (
    <>
      <PageHeader title={tv.title} description={fill(tv.count, { count: formatNumber(all.length, locale) })} />
      {!gate.canAct && <ViewOnlyNote />}
      <ListShell
        {...listText(t, locale, p, tv.searchHint)}
        filters={[
          { key: "status", label: tv.status, options: STATUSES.map((st) => ({ value: st, label: t.vehicleStatus[st] })) },
          { key: "branch", label: tv.branch, options: branchOpts },
          { key: "docs", label: tv.docs, options: DOCS.map((d) => ({ value: d, label: t.expiry[d] })) },
        ]}
      >
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              {/* Status sits next to the plate so it's never pushed off-screen on
                  a tablet; branch and odometer only show when there's room. */}
              <TableHead>{tv.plate}</TableHead>
              <TableHead>{tv.status}</TableHead>
              <TableHead>{tv.vehicle}</TableHead>
              <TableHead className="hidden xl:table-cell">{tv.branch}</TableHead>
              <TableHead>{tv.driver}</TableHead>
              <TableHead className="hidden text-end xl:table-cell">{tv.odometer}</TableHead>
              <TableHead>{tv.documents}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vehicles.map((v) => (
              <TableRow key={v.id}>
                <TableCell>
                  <Link href={`/${locale}/vehicles/${v.id}`}>
                    <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                  </Link>
                </TableCell>
                <TableCell>
                  <StatusBadge tone={vehicleStatusTone[v.status]}>{t.vehicleStatus[v.status]}</StatusBadge>
                </TableCell>
                <TableCell>
                  <Link href={`/${locale}/vehicles/${v.id}`} className="font-medium hover:underline">
                    {v.make} {v.model}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    {t.vehicleType[v.type]} · {formatNumber(v.year, locale).replace(/[٬,]/g, "")}
                  </div>
                </TableCell>
                <TableCell className="hidden xl:table-cell">{locale === "ar" ? v.branch.nameAr : v.branch.nameEn}</TableCell>
                <TableCell>
                  {v.driver ? (
                    locale === "ar" ? v.driver.nameAr : v.driver.nameEn
                  ) : (
                    <span className="text-muted-foreground">{tv.unassigned}</span>
                  )}
                </TableCell>
                <TableCell className="hidden text-end tabular-nums xl:table-cell">
                  {formatNumber(v.odometerKm, locale)} {tv.km}
                </TableCell>
                <TableCell>
                  {v.worstDoc ? (
                    <div>
                      <StatusBadge tone={expiryTone[v.worstDoc.status]}>
                        {t.documentType[v.worstDoc.type]}
                      </StatusBadge>
                      {/* Gregorian + Hijri: many Saudi documents carry Hijri dates */}
                      <div className="mt-1 text-xs text-muted-foreground">
                        {formatDate(v.worstDoc.expiresAt, locale)} · {formatHijri(v.worstDoc.expiresAt, locale)}
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">{tv.allValid}</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      </ListShell>
    </>
  );
}
