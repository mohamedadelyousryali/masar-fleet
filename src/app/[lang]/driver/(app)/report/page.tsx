import { ReportFlow } from "@/components/driver/report-flow";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";

export default async function DriverReport({ searchParams }: PageProps<"/[lang]/driver/report">) {
  const [lang, sp] = await Promise.all([getRootLocale(), searchParams]);
  // The SOS button lands here with the accident path pre-selected.
  return <ReportFlow t={driverDictionaries[lang]} startWith={sp.c === "accident" ? "accident" : undefined} />;
}
