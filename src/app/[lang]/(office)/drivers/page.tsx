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
import { StatusBadge, driverStatusTone, expiryTone } from "@/components/fleet/status-badge";
import { listDrivers } from "@/db/queries/fleet";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export default async function DriversPage() {
  const [t, locale, drivers] = await Promise.all([getDictionary(), getLocale(), listDrivers()]);
  const td = t.drivers;
  // Country names come from the platform, not our dictionary.
  const country = new Intl.DisplayNames([locale === "ar" ? "ar-SA" : "en"], { type: "region" });

  return (
    <>
      <PageHeader title={td.title} description={fill(td.count, { count: formatNumber(drivers.length, locale) })} />
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{td.name}</TableHead>
              <TableHead>{td.nationality}</TableHead>
              <TableHead>{td.language}</TableHead>
              <TableHead>{td.vehicle}</TableHead>
              <TableHead className="text-end">{td.score}</TableHead>
              <TableHead>{t.vehicles.documents}</TableHead>
              <TableHead>{td.status}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {drivers.map((d) => (
              <TableRow key={d.id}>
                <TableCell>
                  <div className="font-medium">{locale === "ar" ? d.nameAr : d.nameEn}</div>
                  <div className="text-xs text-muted-foreground" dir="ltr">
                    {d.phone}
                  </div>
                </TableCell>
                <TableCell>{country.of(d.nationality)}</TableCell>
                <TableCell>{t.languages[d.language]}</TableCell>
                <TableCell>
                  {d.vehicle ? (
                    <PlateNumber letters={d.vehicle.plateLetters} number={d.vehicle.plateNumber} />
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-end font-medium tabular-nums",
                    d.score < 70 && "text-status-danger",
                    d.score >= 85 && "text-status-ok"
                  )}
                >
                  {formatNumber(d.score, locale)}
                </TableCell>
                <TableCell>
                  {d.worstDoc ? (
                    <StatusBadge tone={expiryTone[d.worstDoc.status]}>
                      {t.documentType[d.worstDoc.type]}
                    </StatusBadge>
                  ) : (
                    <span className="text-xs text-muted-foreground">{t.vehicles.allValid}</span>
                  )}
                </TableCell>
                <TableCell>
                  <StatusBadge tone={driverStatusTone[d.status]}>{t.driverStatus[d.status]}</StatusBadge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
