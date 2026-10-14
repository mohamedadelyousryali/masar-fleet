import { ReportFlow } from "@/components/driver-app/report-flow";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";

export default async function DriverReport() {
  const lang = await getRootLocale();
  return <ReportFlow t={driverDictionaries[lang]} />;
}
