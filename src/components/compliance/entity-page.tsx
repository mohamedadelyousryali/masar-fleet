import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/fleet/page-header";
import { PlateNumber } from "@/components/fleet/plate-number";
import { NoAccess } from "@/components/fleet/no-access";
import { EntityDocs, type Slot } from "@/components/compliance/entity-docs";
import { complianceEntities, type ComplianceKind } from "@/components/compliance/entities";
import { complianceSnapshot } from "@/db/queries/compliance";
import { branchOptions } from "@/db/queries/branches";
import { DEFAULT_VALIDITY_YEARS } from "@/domain/compliance/block-rules";
import { docOk } from "@/domain/compliance/standing";
import { getComplianceDictionary } from "@/i18n/compliance-dictionary";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { pageAccess } from "@/lib/auth/guard";
import { formatDate, formatNumber, requestNow } from "@/lib/format";
import { cn } from "@/lib/utils";

// One vehicle or driver from the Compliance table: who it is, compliant or
// not, and a tab per required document to upload or renew it.
export async function ComplianceEntityPage({ kind, id }: { kind: ComplianceKind; id: string }) {
  const gate = await pageAccess("compliance", await getLocale());
  if (!gate) return <NoAccess />;
  const now = requestNow();
  const [t, locale, snap] = await Promise.all([getDictionary(), getLocale(), complianceSnapshot(new Date(now))]);
  const rows = complianceEntities(snap, kind, gate.user.role);
  const e = rows.find((r) => r.id === id);
  if (!e) notFound();
  const branches = await branchOptions(locale);
  const cd = getComplianceDictionary(locale);
  const te = cd.entity;
  const n = (x: number) => formatNumber(x, locale);
  const name = (x: { nameAr: string; nameEn: string }) => (locale === "ar" ? x.nameAr : x.nameEn);

  // Default new expiry: the standard validity from the old expiry, or from
  // today when it has lapsed or isn't on file yet.
  const defaultExpiry = (type: Slot["type"], from?: Date) => {
    const base = new Date(Math.max(from?.getTime() ?? 0, now));
    return new Date(Date.UTC(base.getUTCFullYear() + DEFAULT_VALIDITY_YEARS[type], base.getUTCMonth(), base.getUTCDate())).toISOString().slice(0, 10);
  };
  const slots: Slot[] = e.slots.map(({ type, doc }) => ({
    type,
    label: t.documentType[type],
    ok: docOk(doc),
    doc: doc ? { id: doc.id, number: doc.number, expires: formatDate(doc.expiresAt, locale), days: doc.days } : null,
    defaultExpiry: defaultExpiry(type, doc?.expiresAt),
  }));

  // Next: the next one in the table's order that still isn't compliant.
  const i = rows.findIndex((r) => r.id === id);
  const after = [...rows.slice(i + 1), ...rows.slice(0, i)].find((r) => !r.ok);
  const back = `/${locale}/compliance${kind === "drivers" ? "?tab=drivers" : ""}`;
  const next = after ? { href: `/${locale}/compliance/${kind}/${after.id}`, label: te.next[kind] } : { href: back, label: te.back };

  const v = e.vehicle;
  const dr = e.driver;
  const title = v ? `${v.plateLetters} ${v.plateNumber}` : dr ? name(dr) : "";
  const branch = branches.find((b) => b.value === e.branchId)?.label ?? e.branchId;

  return (
    <>
      <PageHeader title={title} parent={{ label: t.compliance.title, href: back }} ownHeading />
      <header className="mb-6 flex flex-wrap items-center gap-4" data-testid="entity-header">
        {v && (
          <Link prefetch={false} href={`/${locale}/vehicles/${v.id}`}>
            <PlateNumber letters={v.plateLetters} number={v.plateNumber} className="text-sm" />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {v ? `${v.make} ${v.model}` : dr && (
              <Link prefetch={false} href={`/${locale}/drivers/${dr.id}`} className="hover:underline">
                {name(dr)}
              </Link>
            )}
          </h1>
          <p className="text-sm text-muted-foreground">{branch}</p>
        </div>
        <span
          className={cn(
            "inline-flex h-8 items-center rounded-full px-3 text-sm font-medium",
            e.ok ? "bg-success-subtle text-success" : "bg-danger/10 text-danger",
          )}
          data-testid="entity-status"
        >
          {e.ok ? te.ok : fill(te.bad, { bad: n(e.bad), total: n(e.total) })}
        </span>
      </header>
      <EntityDocs
        owner={v ? { vehicleId: v.id } : { driverId: dr!.id }}
        slots={slots}
        canEdit={gate.canAct}
        labels={{ entity: te, renew: cd.renew }}
        locale={locale}
        next={next}
      />
    </>
  );
}
