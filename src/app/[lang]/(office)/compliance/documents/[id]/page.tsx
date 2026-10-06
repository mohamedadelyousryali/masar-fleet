import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ChevronLeft, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlateNumber } from "@/components/fleet/plate-number";
import { StatusBadge, expiryTone } from "@/components/fleet/status-badge";
import { RenewForm, StartRenewalButton } from "@/components/compliance/renew-form";
import { getDocument } from "@/db/queries/compliance";
import { CRITICAL_DRIVER_DOCS, DEFAULT_VALIDITY_YEARS } from "@/domain/compliance/block-rules";
import { CRITICAL_VEHICLE_DOCS } from "@/domain/compliance/expiry";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { canSeeDocument } from "@/lib/auth/permissions";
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

  // Default new expiry: the standard validity, counted from the old expiry
  // (or from today, if it has already lapsed).
  const base = new Date(Math.max(doc.expiresAt.getTime(), requestNow()));
  const defaultExpiry = new Date(Date.UTC(base.getUTCFullYear() + DEFAULT_VALIDITY_YEARS[doc.type], base.getUTCMonth(), base.getUTCDate()))
    .toISOString()
    .slice(0, 10);

  return (
    <>
      <Link href={`/${locale}/compliance`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4 rtl:rotate-180" />
        {tc.back}
      </Link>

      <header className="mb-6 flex flex-wrap items-center gap-4">
        {doc.vehicle && (
          <Link href={`/${locale}/vehicles/${doc.vehicle.id}`}>
            <PlateNumber letters={doc.vehicle.plateLetters} number={doc.vehicle.plateNumber} className="text-sm" />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{fill(tc.renewTitle, { doc: docName })}</h1>
          <p className="text-sm text-muted-foreground">{who}</p>
        </div>
        <StatusBadge tone={expiryTone[doc.status]}>{t.expiry[doc.status]}</StatusBadge>
      </header>

      {blocking && (
        <p className="mb-6 flex items-start gap-2 rounded-xl border border-status-danger/40 bg-status-danger/5 p-3 text-sm text-status-danger">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          {fill(tc.blocksNow, { who })}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{tc.current}</CardTitle>
            <p className="text-xs text-muted-foreground">{tc.flow}</p>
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
            {doc.renewalStartedAt && (
              <p className="mt-3 text-sm text-status-info" data-testid="renewal-owner">
                {doc.renewalOwner
                  ? fill(cd.startedBy, { name: person(doc.renewalOwner), when: formatAgo(doc.renewalStartedAt, locale, requestNow()) })
                  : fill(tc.startedOn, { when: formatAgo(doc.renewalStartedAt, locale, requestNow()) })}
              </p>
            )}
            {doc.renewedAt && doc.previousExpiresAt && (
              <p className="mt-3 text-sm text-status-ok">
                {fill(tc.renewedOn, { when: formatAgo(doc.renewedAt, locale, requestNow()), prev: formatDate(doc.previousExpiresAt, locale) })}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <CardHeader>
            <CardTitle>{tc.recordRenewal}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {!canEdit ? (
              <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">{tc.viewOnly}</p>
            ) : (
              <>
                {!doc.renewalStartedAt && doc.status !== "valid" && (
                  <StartRenewalButton docId={doc.id} labels={{ startRenewal: tc.startRenewal, startRenewalHint: tc.startRenewalHint }} />
                )}
                <RenewForm
                  key={`${doc.id}-${doc.expiresAt}`}
                  docId={doc.id}
                  defaultExpiry={defaultExpiry}
                  locale={locale}
                  labels={{
                    startRenewal: tc.startRenewal,
                    startRenewalHint: tc.startRenewalHint,
                    recordRenewal: tc.recordRenewal,
                    newNumber: tc.newNumber,
                    newExpiry: tc.newExpiry,
                    upload: tc.upload,
                    uploadHint: tc.uploadHint,
                    save: tc.save,
                    saved: tc.saved,
                    errors: tc.errors,
                  }}
                />
              </>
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
              <p className="flex items-center gap-2 text-status-ok" data-testid="can-work-clear">
                <CheckCircle2 className="size-4 shrink-0" />
                {fill(cd.canWork.clear, { who: ownerLabel })}
              </p>
            ) : (
              <>
                <p className="flex items-center gap-2 text-status-danger" data-testid="can-work-blocked">
                  <ShieldAlert className="size-4 shrink-0" />
                  {fill(cd.canWork.blocked, { who: ownerLabel })}
                </p>
                <ul className="mt-2 divide-y">
                  {doc.blockers.map((r) => (
                    <li key={r.kind === "wasl_not_transmitting" ? "wasl" : r.docId} className="flex items-center justify-between gap-3 py-2">
                      <span>{describeBlockReason(r, { reasons: tc.reasons, documentType: t.documentType }, locale)}</span>
                      {r.kind === "wasl_not_transmitting" ? (
                        <Link href={`/${locale}/compliance`} className="text-xs font-medium underline-offset-4 hover:underline">
                          {cd.canWork.wasl}
                        </Link>
                      ) : (
                        r.docId !== doc.id &&
                        canSeeDocument(gate.user.role, r.docType) && (
                          <Link href={`/${locale}/compliance/documents/${r.docId}`} className="text-xs font-medium underline-offset-4 hover:underline">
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
                      {h.kind === "renewed" ? cd.history.renewed : cd.history.started}{" "}
                      <span className="font-normal text-muted-foreground">{fill(cd.history.by, { name: person(h.actor) })}</span>
                    </p>
                    {h.kind === "renewed" && (
                      <p className="text-xs text-muted-foreground">
                        {fill(cd.history.range, { from: day(h.from), to: day(h.to) })}
                        {h.number && (
                          <>
                            {" · "}
                            {fill(cd.history.number, { number: h.number })}
                          </>
                        )}
                      </p>
                    )}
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
