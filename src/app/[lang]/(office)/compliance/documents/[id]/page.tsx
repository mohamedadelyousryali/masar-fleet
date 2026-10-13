import Link from "next/link";
import { PageHeader } from "@/components/fleet/page-header";
import { notFound } from "next/navigation";
import { CheckCircle2, ExternalLink, FileText, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, expiryTone } from "@/components/fleet/status-badge";
import { RenewSheetButton } from "@/components/compliance/renew-sheet";
import { getDocument } from "@/db/queries/compliance";
import { CRITICAL_DRIVER_DOCS, DEFAULT_VALIDITY_YEARS } from "@/domain/compliance/block-rules";
import { CRITICAL_VEHICLE_DOCS } from "@/domain/compliance/expiry";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { canSeeDocument } from "@/lib/auth/permissions";
import { HOLDS_UP, RENEW_AT } from "@/domain/compliance/guide";
import { listDocFiles } from "@/server/doc-files";
import { formatSar } from "@/lib/money";
import { formatAgo, formatDate, formatHijri, formatNumber, requestNow } from "@/lib/format";
import { NoAccess } from "@/components/fleet/no-access";
import { describeBlockReason } from "@/components/compliance/describe";
import { getComplianceDictionary } from "@/i18n/compliance-dictionary";
import { pageAccess } from "@/lib/auth/guard";

export default async function DocumentPage({ params }: PageProps<"/[lang]/compliance/documents/[id]">) {
  const gate = await pageAccess("compliance", await getLocale());
  if (!gate) return <NoAccess />;
  const { id } = await params;
  const [t, locale, doc] = await Promise.all([getDictionary(), getLocale(), getDocument(id)]);
  if (!doc) notFound();
  // Maintenance only opens its own documents (Fahas).
  if (!canSeeDocument(gate.user.role, doc.type)) return <NoAccess />;
  const tc = t.compliance;
  const cd = getComplianceDictionary(locale);
  const person = (p: { nameAr: string; nameEn: string } | null) => (p ? (locale === "ar" ? p.nameAr : p.nameEn) : cd.history.system);
  const day = (iso?: string) => (iso ? formatDate(new Date(`${iso}T00:00:00Z`), locale) : "–");
  const n = (x: number) => formatNumber(x, locale);
  const canEdit = gate.canAct;
  const docName = t.documentType[doc.type];
  const who = doc.vehicle ? `${doc.vehicle.make} ${doc.vehicle.model}` : doc.driver ? (locale === "ar" ? doc.driver.nameAr : doc.driver.nameEn) : "";
  // Who the "Can it work?" answer is about: the vehicle (by plate) or the driver.
  const ownerLabel = doc.vehicle ? `${doc.vehicle.plateLetters} ${doc.vehicle.plateNumber}` : who;
  const critical = doc.vehicleId ? CRITICAL_VEHICLE_DOCS.includes(doc.type) : CRITICAL_DRIVER_DOCS.includes(doc.type);
  const blocking = critical && doc.status === "expired";
  const renewAt = RENEW_AT[doc.type];
  const holds = HOLDS_UP[doc.type];
  const files = await listDocFiles(doc.id);

  // Default new expiry: the standard validity, counted from the old expiry
  // (or from today, if it has already lapsed).
  const base = new Date(Math.max(doc.expiresAt.getTime(), requestNow()));
  const defaultExpiry = new Date(Date.UTC(base.getUTCFullYear() + DEFAULT_VALIDITY_YEARS[doc.type], base.getUTCMonth(), base.getUTCDate()))
    .toISOString()
    .slice(0, 10);

  return (
    <>
      <PageHeader title={docName} parent={{ label: tc.title, href: `/${locale}/compliance` }} ownHeading />
      <header className="mb-6 flex flex-wrap items-center gap-4">
        {doc.vehicle && (
          <Link prefetch={false} href={`/${locale}/vehicles/${doc.vehicle.id}`}>
            <PlateNumber letters={doc.vehicle.plateLetters} number={doc.vehicle.plateNumber} className="text-sm" />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{fill(tc.renewTitle, { doc: docName })}</h1>
          <p className="text-sm text-muted-foreground">{who}</p>
        </div>
        <StatusBadge tone={expiryTone[doc.status]}>{t.expiry[doc.status]}</StatusBadge>
        {canEdit && (
          <RenewSheetButton
            target={{ docId: doc.id }}
            title={docName}
            owner={doc.vehicle ? { plate: { letters: doc.vehicle.plateLetters, number: doc.vehicle.plateNumber } } : { name: who }}
            current={{ number: doc.number, expires: formatDate(doc.expiresAt, locale) }}
            status={{ tone: expiryTone[doc.status], label: t.expiry[doc.status] }}
            defaultExpiry={defaultExpiry}
            labels={cd.renew}
            locale={locale}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            testId="renew-open"
          >
            {cd.renew.title}
          </RenewSheetButton>
        )}
      </header>

      {blocking && (
        <p className="mb-6 flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/5 p-3 text-sm text-danger">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          {fill(tc.blocksNow, { who })}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{tc.current}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y text-sm">
              <Row label={tc.number} value={<span dir="ltr" className="font-mono text-xs">{doc.number}</span>} />
              <Row label={tc.expires} value={formatDate(doc.expiresAt, locale)} />
              <Row label={t.profile.hijri} value={formatHijri(doc.expiresAt, locale)} />
              <Row
                label={tc.status}
                value={doc.days >= 0 ? fill(t.profile.daysLeft, { days: n(doc.days) }) : fill(t.profile.daysAgo, { days: n(-doc.days) })}
              />
            </dl>
            <dl className="divide-y border-t text-sm">
              <Row
                label={cd.renewAt}
                value={
                  renewAt.url ? (
                    <a href={renewAt.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline" data-testid="renew-at">
                      {cd.sites[renewAt.site as keyof typeof cd.sites]}
                      <ExternalLink className="size-3.5" />
                    </a>
                  ) : (
                    cd.sites[renewAt.site as keyof typeof cd.sites]
                  )
                }
              />
            </dl>
            {holds && (
              <p className="mt-3 text-xs text-muted-foreground" data-testid="holds-up">
                {fill(cd.holdsUpLong, { docs: holds.map((x) => t.documentType[x]).join(locale === "ar" ? "، " : ", ") })}
              </p>
            )}
            {doc.renewedAt && doc.previousExpiresAt && (
              <p className="mt-3 text-sm text-success">
                {fill(tc.renewedOn, { when: formatAgo(doc.renewedAt, locale, requestNow()), prev: formatDate(doc.previousExpiresAt, locale) })}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Can it work? The live block state after this document (docs/ux/compliance.md) */}
        <Card data-testid="can-work">
          <CardHeader>
            <CardTitle>{cd.canWork.title}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {doc.blockers.length === 0 ? (
              <p className="flex items-center gap-2 text-success" data-testid="can-work-clear">
                <CheckCircle2 className="size-4 shrink-0" />
                {fill(cd.canWork.clear, { who: ownerLabel })}
              </p>
            ) : (
              <>
                <p className="flex items-center gap-2 text-danger" data-testid="can-work-blocked">
                  <ShieldAlert className="size-4 shrink-0" />
                  {fill(cd.canWork.blocked, { who: ownerLabel })}
                </p>
                <ul className="mt-2 divide-y">
                  {doc.blockers.map((r) => (
                    <li key={r.kind === "wasl_not_transmitting" ? "wasl" : r.docId} className="flex items-center justify-between gap-3 py-2">
                      <span>{describeBlockReason(r, { reasons: tc.reasons, documentType: t.documentType }, locale)}</span>
                      {r.kind === "wasl_not_transmitting" ? (
                        <Link prefetch={false} href={`/${locale}/compliance`} className="text-xs font-medium underline-offset-4 hover:underline">
                          {cd.canWork.wasl}
                        </Link>
                      ) : (
                        r.docId !== doc.id &&
                        canSeeDocument(gate.user.role, r.docType) && (
                          <Link prefetch={false} href={`/${locale}/compliance/documents/${r.docId}`} className="text-xs font-medium underline-offset-4 hover:underline">
                            {cd.canWork.fix}
                          </Link>
                        )
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardContent>
        </Card>

        <Card data-testid="doc-files">
          <CardHeader>
            <CardTitle>{cd.files}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {files.length === 0 ? (
              <p className="text-muted-foreground">{cd.noFiles}</p>
            ) : (
              <ul className="divide-y">
                {files.map((f) => (
                  <li key={f.id} className="flex items-center justify-between gap-3 py-2">
                    <a href={`/api/doc-files/${f.id}`} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 hover:underline" data-testid="doc-file">
                      <FileText className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate" dir="auto">{f.name}</span>
                    </a>
                    <span className="shrink-0 text-xs text-muted-foreground">{formatAgo(f.createdAt, locale, requestNow())}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card data-testid="doc-history">
          <CardHeader>
            <CardTitle>{cd.history.title}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {doc.history.length === 0 ? (
              <p className="text-muted-foreground">{cd.history.empty}</p>
            ) : (
              <ol className="space-y-3 border-s ps-4">
                {doc.history.map((h, i) => (
                  <li key={i}>
                    <p className="font-medium">
                      {h.kind === "renewed" ? cd.history.renewed : cd.history.added}{" "}
                      <span className="font-normal text-muted-foreground">{fill(cd.history.by, { name: person(h.actor) })}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {h.kind === "renewed" && h.from ? fill(cd.history.range, { from: day(h.from), to: day(h.to) }) : day(h.to)}
                      {h.number && (
                        <>
                          {" · "}
                          {fill(cd.history.number, { number: h.number })}
                        </>
                      )}
                      {h.costSar != null && (
                        <>
                          {" · "}
                          {fill(cd.history.cost, { amount: formatSar(h.costSar, locale) })}
                        </>
                      )}
                      {h.fileId && (
                        <>
                          {" · "}
                          <a href={`/api/doc-files/${h.fileId}`} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline" data-testid="history-pdf">
                            {cd.history.pdf}
                          </a>
                        </>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatAgo(h.at, locale, requestNow())}</p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-end">{value}</dd>
    </div>
  );
}
