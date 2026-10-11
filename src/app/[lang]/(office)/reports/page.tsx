import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { NoAccess } from "@/components/fleet/no-access";
import { PageHeader } from "@/components/fleet/page-header";
import { DownloadMenu, PrintHeader } from "@/components/reports/download-menu";
import { fleetTab } from "@/components/reports/fleet-tab";
import { moduleTab, type ModuleTabKey } from "@/components/reports/module-tab";
import { workshopsTab } from "@/components/reports/workshops-tab";
import { PeriodBar } from "@/components/reports/period-bar";
import { SavedList, type SavedItem } from "@/components/reports/saved-list";
import { branchOptions } from "@/db/queries/branches";
import { earliestDataDate } from "@/db/queries/reports";
import { listSavedReports, type SavedReportRow } from "@/db/queries/saved-reports";
import { configToParams, parseConfig, type ReportConfig } from "@/domain/reports/builder";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { getReportBuilderDictionary } from "@/i18n/report-builder-dictionary";
import { pageAccess } from "@/lib/auth/guard";
import { formatDate, requestNow } from "@/lib/format";
import { fileTag, periodParams, resolvePeriod } from "@/lib/report-period";
import { cn } from "@/lib/utils";
import { HeaderActions } from "@/components/layout/header-actions";
import type { Sheet } from "@/lib/xlsx";

const TABS = ["fleet", "fuel", "maintenance", "workshops", "shipments", "incidents", "saved"] as const;
type Tab = (typeof TABS)[number];

// Reports (docs/ux/reports.md): one tab per module with ready-made charts,
// a Saved tab, and the builder behind "New report" / "Customize". Period,
// branch and tab live in the URL; every tab can be downloaded as it is shown.
export default async function ReportsPage({ searchParams }: PageProps<"/[lang]/reports">) {
  const locale = await getLocale();
  const gate = await pageAccess("reports", locale);
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const now = new Date(requestNow());
  const period = resolvePeriod(sp, now);
  const branchOpts = await branchOptions(locale);
  const branch = typeof sp.branch === "string" && branchOpts.some((b) => b.value === sp.branch) ? sp.branch : null;
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "fleet";

  const [t, earliest] = await Promise.all([getDictionary(), earliestDataDate()]);
  const tr = getInsightsDictionary(locale).reports;
  const rb = getReportBuilderDictionary(locale);
  const pp = periodParams(period, branch);
  const tabHref = (k: Tab) => {
    const q = new URLSearchParams(pp);
    if (k !== "fleet") q.set("tab", k);
    return `/${locale}/reports?${q}`;
  };
  const builderHref = (c?: ReportConfig) => `/${locale}/reports/builder?${c ? `${configToParams(c)}&` : ""}${pp}`;

  let content: React.ReactNode;
  let sheets: Sheet[] = [];
  if (tab === "fleet") {
    ({ content, sheets } = await fleetTab({ period, branch, now, earliest, locale, t, sp }));
  } else if (tab === "workshops") {
    ({ content, sheets } = await workshopsTab({ scope: { from: period.from, to: period.to, branchId: branch }, locale, rb, kpiLabels: tr }));
  } else if (tab === "saved") {
    content = await savedTab(gate.user.id, gate.user.role === "admin", locale, rb, builderHref(), (r) => `/${locale}/reports/builder?saved=${r.id}&${pp}`);
  } else {
    const scope = { from: period.from, to: period.to, branchId: branch };
    const len = period.to.getTime() - period.from.getTime();
    const previous = { from: new Date(period.from.getTime() - len), to: period.from, branchId: branch };
    ({ content, sheets } = await moduleTab(tab as ModuleTabKey, { scope, previous, locale, t, rb, builderHref, kpiLabels: tr }));
  }

  const branchLabel = branch ? branchOpts.find((b) => b.value === branch)?.label : tr.allBranches;
  const periodLabel = `${formatDate(period.from, locale)} – ${formatDate(new Date(period.to.getTime() - 1), locale)}`;

  return (
    <>
      <PrintHeader
        appName={t.app.name}
        title={`${tr.title} · ${rb.tabs[tab]}`}
        lines={[periodLabel, branchLabel ?? "", fill(rb.printed, { date: formatDate(now, locale) })]}
      />

      {/* Title and page actions sit in the top bar: secondary first, primary
          last (closest to the end edge). */}
      <PageHeader title={tr.title} />
      <HeaderActions>
        {tab !== "saved" && (
          <DownloadMenu
            sheets={sheets}
            fileBase={`masar-${tab}_${fileTag(period, branch)}`}
            rtl={locale === "ar"}
            labels={{ download: rb.download, excel: rb.excel, excelHint: rb.excelHint, csv: rb.csv, pdf: rb.pdf, pdfHint: rb.pdfHint }}
          />
        )}
        <Link prefetch={false} href={builderHref()} className={buttonVariants({ size: "sm" })} data-testid="new-report">
          <Plus className="size-4" />
          {rb.newReport}
        </Link>
      </HeaderActions>

      <div className="mb-5 border-b border-border print:hidden">
        <nav className="-mb-px flex min-w-0 gap-1 overflow-x-auto" aria-label={tr.title}>
          {TABS.map((k) => (
            <Link prefetch={false}
              key={k}
              href={tabHref(k)}
              aria-current={k === tab ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 px-3 py-2 text-sm whitespace-nowrap transition-colors",
                k === tab ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {rb.tabs[k]}
            </Link>
          ))}
        </nav>
      </div>

      {tab !== "saved" && <PeriodBar period={period} branch={branch} branches={branchOpts} earliest={earliest} now={now} tr={tr} />}
      {content}
    </>
  );
}

async function savedTab(
  userId: string,
  isAdmin: boolean,
  locale: "ar" | "en",
  rb: ReturnType<typeof getReportBuilderDictionary>,
  newHref: string,
  open: (r: SavedReportRow) => string
) {
  const { mine, shared } = await listSavedReports(userId);
  const item = (r: SavedReportRow): SavedItem => {
    const c = parseConfig(Object.fromEntries(new URLSearchParams(r.config)));
    return {
      id: r.id,
      name: r.name,
      source: rb.sources[c.source],
      owner: locale === "ar" ? r.ownerAr : r.ownerEn,
      updated: formatDate(r.updatedAt, locale),
      shared: r.shared,
      href: open(r),
      canDelete: r.userId === userId || isAdmin,
    };
  };
  return (
    <SavedList
      mine={mine.map(item)}
      shared={shared.map(item)}
      newHref={newHref}
      labels={{ ...rb.saved, errors: rb.errors, newReport: rb.newReport }}
    />
  );
}
