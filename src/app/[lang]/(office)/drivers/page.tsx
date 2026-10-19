import Link from "next/link";
import { PageHeader } from "@/components/organisms/page-header";
import { PlateNumber } from "@/components/atoms/plate-number";
import { Badge } from "@/components/atoms/badge";
import { driverStatusTone, expiryTone } from "@/components/fleet/status-tone";
import { ScoreNumber, ScoreTrend, reasonText } from "@/components/drivers/score";
import { listDrivers } from "@/db/queries/fleet";
import { driverScorecards } from "@/db/queries/scoring";
import { mainReason } from "@/domain/drivers/score";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatNumber, requestNow } from "@/lib/format";
import { NoAccess, ViewOnlyNote } from "@/components/molecules/no-access";
import { pageAccess } from "@/lib/auth/guard";
import { DataTable } from "@/components/organisms/data-table";
import { matches, pageSize, paginate, param, plateSearchText } from "@/domain/list/query";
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
  const size = pageSize(param(sp, "size"));
  const p = paginate(filtered, param(sp, "page"), size);
  const n = (x: number) => formatNumber(x, locale);
  const th = "[&>th]:px-3 [&>th]:py-3 [&>th]:text-start [&>th]:text-body-strong [&>th]:whitespace-nowrap";
  const tdc = "[&>td]:px-3 [&>td]:py-3 [&>td]:whitespace-nowrap";
  const drivers = p.rows;
  const statuses = Object.keys(t.driverStatus) as (keyof typeof t.driverStatus)[];
  // Country names come from the platform, not our dictionary.
  const country = new Intl.DisplayNames([locale === "ar" ? "ar-SA" : "en"], { type: "region" });

  return (
    // The page never scrolls: the table takes the height left and scrolls inside.
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={td.title} />
      {!gate.canAct && <ViewOnlyNote />}
      <div className="flex min-h-0 flex-1 flex-col">
        <DataTable
          summary={fill(t.list.showing, { from: n(p.from), to: n(p.to), total: n(p.total) })}
          page={p.page}
          pages={p.pages}
          size={size}
          empty={p.total === 0}
          labels={{ ...t.list, search: tm.searchHint }}
          filters={[
            { key: "status", label: tm.status, options: statuses.map((st) => ({ value: st, label: t.driverStatus[st] })) },
            { key: "branch", label: tm.branch, options: branchOpts },
            { key: "docs", label: tm.docs, options: DOCS.map((d) => ({ value: d, label: t.expiry[d] })) },
          ]}
        >
          <table className="w-full text-body">
            <thead className="bg-neutral-subtle text-tertiary">
              <tr className={th}>
                <th>{td.name}</th>
                <th>{ts.phone}</th>
                <th>{td.nationality}</th>
                <th>{td.vehicle}</th>
                <th>{ts.column}</th>
                <th>{ts.reason}</th>
                <th>{t.vehicles.documents}</th>
                <th>{td.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-subtle">
              {drivers.map((d) => {
                const r = mainReason(d.card.current);
                return (
                  <tr key={d.id} className={tdc}>
                    <td>
                      <Link prefetch={false} href={`/${locale}/drivers/${d.id}`} className="font-medium hover:underline">
                        {locale === "ar" ? d.nameAr : d.nameEn}
                      </Link>
                    </td>
                    <td dir="ltr" className="text-start text-tertiary tabular-nums">
                      {d.phone}
                    </td>
                    <td>{country.of(d.nationality)}</td>
                    <td>
                      {d.vehicle ? (
                        <PlateNumber letters={d.vehicle.plateLetters} number={d.vehicle.plateNumber} />
                      ) : (
                        <span className="text-tertiary">—</span>
                      )}
                    </td>
                    <td>
                      <Link prefetch={false} href={`/${locale}/drivers/${d.id}`} className="inline-flex items-center gap-1.5" title={ts.open}>
                        <ScoreNumber score={d.card.current} locale={locale} />
                        <ScoreTrend current={d.card.current.score} previous={d.card.previous.score} ts={ts} locale={locale} />
                      </Link>
                    </td>
                    <td className="max-w-72 truncate text-tertiary" title={r ? `${ts.parts[r.key]}: ${reasonText(r, ts, locale)}` : undefined}>
                      {r ? `${ts.parts[r.key]}: ${reasonText(r, ts, locale)}` : ts.fullMarks}
                    </td>
                    <td>
                      {d.worstDoc ? (
                        <Badge dot tone={expiryTone[d.worstDoc.status]}>{t.documentType[d.worstDoc.type]}</Badge>
                      ) : (
                        <span className="text-tertiary">{t.vehicles.allValid}</span>
                      )}
                    </td>
                    <td>
                      <Badge dot tone={driverStatusTone[d.status]}>{t.driverStatus[d.status]}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTable>
      </div>
    </div>
  );
}
