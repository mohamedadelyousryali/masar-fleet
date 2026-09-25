import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, incidentStatusTone } from "@/components/fleet/status-badge";
import { listFuel } from "@/db/queries/ops";
import { LOCATION_TOLERANCE_M } from "@/domain/fuel/anomaly";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatAgo, formatDate, formatNumber, formatTime } from "@/lib/format";

export default async function FuelPage() {
  const [t, locale, data] = await Promise.all([getDictionary(), getLocale(), listFuel()]);
  const tf = t.fuel;
  const n = (x: number) => formatNumber(x, locale);

  return (
    <>
      <PageHeader title={tf.title} description={tf.subtitle} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label={`${tf.liters} · ${tf.last7}`} value={n(data.totals.liters)} />
        <Kpi label={`${tf.spend} · ${tf.last7}`} value={`${n(data.totals.sar)} ${tf.sar}`} />
        <Kpi label={tf.vat} value={`${n(data.totals.vatSar)} ${tf.sar}`} />
        <Kpi label={tf.anomalies} value={n(data.anomalies.filter((a) => !["closed", "dismissed", "resolved"].includes(a.incident.status)).length)} warn />
      </div>

      {data.anomalies.length > 0 && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{tf.anomalies}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ul className="divide-y">
              {data.anomalies.map(({ incident: i, vehicle: v }) => (
                <li key={i.id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                  <PlateNumber letters={v.plateLetters} number={v.plateNumber} />
                  <span className="min-w-0 flex-1">
                    {v.make} {v.model}
                    <span className="block text-xs text-muted-foreground">
                      <span dir="ltr">INC-{i.number}</span> · {formatAgo(i.openedAt, locale)}
                    </span>
                  </span>
                  <StatusBadge tone={incidentStatusTone[i.status]}>{t.incidentStatus[i.status]}</StatusBadge>
                  <Link href={`/${locale}/fuel/${i.id}`} className="rounded-lg border px-3 py-1.5 font-medium hover:bg-muted">
                    {tf.investigate}
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {tf.transactions} · {tf.last7}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="border-b text-muted-foreground">
              <tr className="[&>th]:px-4 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">
                <th>{tf.when}</th>
                <th>{t.vehicles.vehicle}</th>
                <th>{tf.station}</th>
                <th className="text-end!">{tf.liters}</th>
                <th className="text-end!">{tf.spend}</th>
                <th>{tf.gps}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.transactions.slice(0, 120).map((r) => (
                <tr key={r.id} className="[&>td]:px-4 [&>td]:py-2">
                  <td className="whitespace-nowrap">
                    {formatDate(r.at, locale)} <span className="text-muted-foreground">{formatTime(r.at, locale)}</span>
                  </td>
                  <td>
                    <Link href={`/${locale}/vehicles/${r.vehicle.id}?tab=overview`}>
                      <PlateNumber letters={r.vehicle.plateLetters} number={r.vehicle.plateNumber} />
                    </Link>
                  </td>
                  <td>{locale === "ar" ? r.stationNameAr : r.stationNameEn}</td>
                  <td className="text-end tabular-nums">{n(Math.round(r.liters))}</td>
                  <td className="text-end tabular-nums">{n(Math.round(r.amountSar))}</td>
                  <td>
                    {r.distanceM <= LOCATION_TOLERANCE_M ? (
                      <StatusBadge tone="ok">{tf.gpsOk}</StatusBadge>
                    ) : (
                      <StatusBadge tone="danger">{fill(tf.gpsFar, { km: n(+(r.distanceM / 1000).toFixed(1)) })}</StatusBadge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </>
  );
}

function Kpi({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <Card size="sm">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={`mt-1 text-xl font-semibold tabular-nums ${warn && value !== "0" && value !== "٠" ? "text-status-warn-foreground" : ""}`}>
          {value}
        </p>
      </CardContent>
    </Card>
  );
}
