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

export default async function VehiclesPage() {
  const [t, locale, vehicles] = await Promise.all([getDictionary(), getLocale(), listVehicles()]);
  const tv = t.vehicles;

  return (
    <>
      <PageHeader title={tv.title} description={fill(tv.count, { count: formatNumber(vehicles.length, locale) })} />
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{tv.plate}</TableHead>
              <TableHead>{tv.vehicle}</TableHead>
              <TableHead>{tv.branch}</TableHead>
              <TableHead>{tv.driver}</TableHead>
              <TableHead className="text-end">{tv.odometer}</TableHead>
              <TableHead>{tv.documents}</TableHead>
              <TableHead>{tv.status}</TableHead>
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
                  <Link href={`/${locale}/vehicles/${v.id}`} className="font-medium hover:underline">
                    {v.make} {v.model}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    {t.vehicleType[v.type]} · {formatNumber(v.year, locale).replace(/[٬,]/g, "")}
                  </div>
                </TableCell>
                <TableCell>{locale === "ar" ? v.branch.nameAr : v.branch.nameEn}</TableCell>
                <TableCell>
                  {v.driver ? (
                    locale === "ar" ? v.driver.nameAr : v.driver.nameEn
                  ) : (
                    <span className="text-muted-foreground">{tv.unassigned}</span>
                  )}
                </TableCell>
                <TableCell className="text-end tabular-nums">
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
                <TableCell>
                  <StatusBadge tone={vehicleStatusTone[v.status]}>{t.vehicleStatus[v.status]}</StatusBadge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
