import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/fleet/page-header";
import { NoAccess } from "@/components/fleet/no-access";
import { BuilderControls } from "@/components/reports/builder-controls";
import { DownloadMenu, PrintHeader } from "@/components/reports/download-menu";
import { dimLabel, measureInfo } from "@/components/reports/module-tab";
import { PeriodBar } from "@/components/reports/period-bar";
import { ReportChart } from "@/components/reports/report-chart";
import { SaveReport } from "@/components/reports/save-report";
import { branchOptions } from "@/db/queries/branches";
import { loadReportData } from "@/db/queries/report-data";
import { earliestDataDate } from "@/db/queries/reports";
import { getSavedReport } from "@/db/queries/saved-reports";
import { dimOptions, isTimeDim, parseConfig, runReport, type DimValue } from "@/domain/reports/builder";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { getInsightsDictionary } from "@/i18n/insights-dictionary";
import { getReportBuilderDictionary } from "@/i18n/report-builder-dictionary";
import { pageAccess } from "@/lib/auth/guard";
import { formatDate, formatNumber, requestNow } from "@/lib/format";
import { resultSheet } from "@/lib/report-format";
import { fileTag, periodParams, resolvePeriod } from "@/lib/report-period";

// The report builder (docs/ux/reports.md, Flow 3). The whole report is in
// the URL, so a link, a bookmark, a saved report and "Customize" on a tab
// chart all open the same thing.
export default async function ReportBuilderPage({ searchParams }: PageProps<"/[lang]/reports/builder">) {
  const locale = await getLocale();
  const gate = await pageAccess("reports", locale);
  if (!gate) return <NoAccess />;
  const sp = await searchParams;
  const rb = getReportBuilderDictionary(locale);

  // ?saved=id alone: open the saved settings (period and branch included).
  const savedId = typeof sp.saved === "string" ? sp.saved : null;
  const saved = savedId ? await getSavedReport(savedId, gate.user.id) : null;
  if (saved && !sp.src) redirect(`/${locale}/reports/builder?${saved.config}&saved=${saved.id}`);

  const now = new Date(requestNow());
  const period = resolvePeriod(sp, now);
  const branchOpts = await branchOptions(locale);
  const branch = typeof sp.branch === "string" && branchOpts.some((b) => b.value === sp.branch) ? sp.branch : null;
  const config = parseConfig(sp);

  const [t, earliest] = await Promise.all([getDictionary(), earliestDataDate()]);
  const tr = getInsightsDictionary(locale).reports;
  const data = await loadReportData(config.source, { from: period.from, to: period.to, branchId: branch }, locale, t, rb, now);
  const result = runReport(config, data, rb.other);
  const measures = measureInfo(config, rb);
  const groupLabel = dimLabel(config.group, rb);

  const options: Record<string, DimValue[]> = {};
  for (const d of data.rows.length ? Object.keys(data.rows[0].d) : []) if (!isTimeDim(d)) options[d] = dimOptions(data, d);

  const autoTitle = `${measures.map((m) => m.label).join(", ")} · ${groupLabel}${config.split ? ` · ${dimLabel(config.split, rb)}` : ""}`;
  const title = saved?.name ?? autoTitle;
  const branchLabel = branch ? branchOpts.find((b) => b.value === branch)?.label ?? branch : tr.allBranches;
  const periodLabel = `${formatDate(period.from, locale)} – ${formatDate(new Date(period.to.getTime() - 1), locale)}`;
  const filterText = config.filters.map((f) => `${dimLabel(f.dim, rb)}: ${options[f.dim]?.find((o) => o.k === f.value)?.l ?? f.value}`).join(" · ");

  const sheets = [
    resultSheet(title, result, measures, groupLabel, rb.total),
    {
      name: rb.builder.about,
      rows: [
        [rb.builder.report, title],
        [rb.builder.source, rb.sources[config.source]],
        [tr.period, periodLabel],
        [tr.branch, branchLabel],
        [rb.builder.filters, filterText || "—"],
        [rb.builder.counted, result.matched],
        [rb.builder.created, formatDate(now, locale)],
      ],
    },
  ];

  return (
    <>
      <Link href={`/${locale}/reports?${periodParams(period, branch)}`} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground print:hidden">
        <ArrowLeft className="size-4 rtl:-scale-x-100" />
        {rb.builder.back}
      </Link>
      <PageHeader title={saved ? saved.name : rb.builder.title} description={saved ? fill(rb.builder.owner, { name: locale === "ar" ? saved.ownerAr : saved.ownerEn }) : rb.builder.subtitle}>
        <div className="flex flex-wrap gap-2 print:hidden">
          <SaveReport saved={saved ? { id: saved.id, name: saved.name, mine: saved.userId === gate.user.id } : null} rb={rb} />
          <DownloadMenu
            sheets={sheets}
            fileBase={`masar-report_${fileTag(period, branch)}`}
            rtl={locale === "ar"}
            labels={{ download: rb.download, excel: rb.excel, excelHint: rb.excelHint, csv: rb.csv, pdf: rb.pdf, pdfHint: rb.pdfHint }}
          />
        </div>
      </PageHeader>

      <PrintHeader appName={t.app.name} title={title} lines={[periodLabel, branchLabel, filterText, fill(rb.printed, { date: formatDate(now, locale) })]} />

      <PeriodBar period={period} branch={branch} branches={branchOpts} earliest={earliest} now={now} tr={tr}>
        <span />
      </PeriodBar>

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <Card size="sm" className="h-fit print:hidden">
          <CardContent>
            <BuilderControls config={config} options={options} rb={rb} />
          </CardContent>
        </Card>

        <Card className="min-w-0 break-inside-avoid" data-testid="builder-result">
          <CardHeader>
            <CardTitle>{autoTitle}</CardTitle>
            <CardDescription>
              {rb.sources[config.source]} · {fill(rb.rows, { n: formatNumber(result.matched, locale) })}
              {filterText && ` · ${filterText}`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ReportChart
              key={config.chart}
              result={result}
              measures={measures}
              chart={config.chart}
              groupLabel={groupLabel}
              locale={locale}
              height={320}
              initialTable={config.chart === "table"}
              labels={{ showData: rb.showData, hideData: rb.hideData, total: rb.total, other: rb.other, noData: rb.noData, noDataHint: rb.noDataHint }}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
