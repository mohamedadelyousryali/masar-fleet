import { redirect } from "next/navigation";
import { FuelLog } from "@/components/driver-app/fuel-log";
import { getDriverHome } from "@/db/queries/ops";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";
import { requireDriver } from "@/lib/session";

export default async function DriverFuel() {
  const [lang, driver] = await Promise.all([getRootLocale(), requireDriver()]);
  const home = await getDriverHome(driver.id);
  if (!home.vehicle) redirect(`/${lang}/driver`);
  return <FuelLog t={driverDictionaries[lang]} fuelType={home.vehicle.fuelType} />;
}
