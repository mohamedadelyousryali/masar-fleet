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
import { StatusBadge, driverStatusTone, expiryTone } from "@/components/fleet/status-badge";
import { ScoreNumber, ScoreTrend, reasonText } from "@/components/drivers/score";
import { listDrivers } from "@/db/queries/fleet";
import { driverScorecards } from "@/db/queries/scoring";
import { mainReason } from "@/domain/drivers/score";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatNumber, requestNow } from "@/lib/format";
import { NoAccess, ViewOnlyNote } from "@/components/fleet/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { ListShell } from "@/components/fleet/list-shell";
import { listText } from "@/components/fleet/list-labels";
import { matches, paginate, param, plateSearchText } from "@/domain/list/query";
import { branchOptions } from "@/db/queries/branches";
import { getMonitoringDictionary } from "@/i18n/monitoring-dictionary";

const DOCS = ["expired", "expiring", "valid"] as const;

export default async function DriversPage({ searchParams }: PageProps<"/[lang]/drivers">) {
  const gate = await pageAccess("drivers", await getLocale());
  if (!gate) return <NoAccess />;
  const [t, locale, list, cards, sp] = await Promise.all([
    getDictionary(),
    getLocale(),
    listDrivers(),
    driverScorecards(new Date(requestNow())),
    searchParams,
  ]);
  const branchOpts = await branchOptions(locale);
  const tm = getMonitoringDictionary(locale).drivers;
  const td = t.drivers;
  const ts = getInsightsDictionary(locale).score;
  // Lowest score first: the ranking answers "who do I coach this week?" (P6).
  // Search and filters as on Vehicles (docs/ux/monitoring.md).
  const q = param(sp, "q");
  const status = param(sp, "status");
  const branch = param(sp, "branch");
  const docs = param(sp, "docs");
  const filtered = list
    .filter((d) => {
      if (status && d.status !== status) return false;
      if (branch && d.branchId !== branch) return false;
      if (docs && (d.worstDoc?.status ?? "valid") !== docs) return false;
      return matches(q, d.nameAr, d.nameEn, d.phone, ...(d.vehicle ? plateSearchText(d.vehicle.plateLetters, d.vehicle.plateNumber) : []));
    })
    .map((d) => ({ ...d, card: cards.get(d.id)! }))
    .sort((a, b) => a.card.current.score - b.card.current.score);
  const p = paginate(filtered, param(sp, "page"));
  const drivers = p.rows;
  const statuses = Object.keys(t.driverStatus) as (keyof typeof t.driverStatus)[];
  // Country names come from the platform, not our dictionary.
  const country = new Intl.DisplayNames([locale === "ar" ? "ar-SA" : "en"], { type: "region" });

  return (
    <>
      <PageHeader title={td.title} description={`${fill(td.count, { count: formatNumber(list.length, locale) })} · ${ts.sortHint}`} />
      {!gate.canAct && <ViewOnlyNote />}
      <ListShell
        {...listText(t, locale, p, tm.searchHint)}
        filters={[
          { key: "status", label: tm.status, options: statuses.map((st) => ({ value: st, label: t.driverStatus[st] })) },
          { key: "branch", label: tm.branch, options: branchOpts },
          { key: "docs", label: tm.docs, options: DOCS.map((d) => ({ value: d, label: t.expiry[d] })) },
        ]}
      >
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{td.name}</TableHead>
              <TableHead>{td.nationality}</TableHead>
              <TableHead>{td.language}</TableHead>
              <TableHead>{td.vehicle}</TableHead>
              <TableHead className="text-end">{ts.column}</TableHead>
              <TableHead>{ts.reason}</TableHead>
              <TableHead>{t.vehicles.documents}</TableHead>
              <TableHead>{td.status}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {drivers.map((d) => (
              <TableRow key={d.id}>
                <TableCell>
                  <Link href={`/${locale}/drivers/${d.id}`} className="font-medium hover:underline">
                    {locale === "ar" ? d.nameAr : d.nameEn}
                  </Link>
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
                <TableCell className="text-end whitespace-nowrap">
                  <Link href={`/${locale}/drivers/${d.id}`} className="inline-flex items-center gap-1.5" title={ts.open}>
                    <ScoreTrend current={d.card.current.score} previous={d.card.previous.score} ts={ts} locale={locale} />
                    <ScoreNumber score={d.card.current} locale={locale} />
                  </Link>
                </TableCell>
                <TableCell className="max-w-64 min-w-48 text-xs whitespace-normal text-muted-foreground">
                  {(() => {
                    const r = mainReason(d.card.current);
                    return r ? <span className="line-clamp-2">{`${ts.parts[r.key]}: ${reasonText(r, ts, locale)}`}</span> : ts.fullMarks;
                  })()}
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
      </ListShell>
    </>
  );
}
