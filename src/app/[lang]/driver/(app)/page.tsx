import Link from "next/link";
import { CircleCheck, Fuel, MapPin, Wrench } from "lucide-react";
import { Card, CardContent } from "@/components/molecules/card";
import { PlateNumber } from "@/components/atoms/plate-number";
import { TripButton } from "@/components/driver/trip-button";
import { CantDeliver } from "@/components/driver/cant-deliver";
import { MaintenanceTask } from "@/components/driver/maintenance-task";
import { getDriverHome } from "@/db/queries/ops";
import { getRootLocale } from "@/i18n/dictionary";
import { driverDictionaries } from "@/i18n/driver-dictionary";
import { requireDriver } from "@/lib/session";
import { cn } from "@/lib/utils";

export default async function DriverToday() {
  const [lang, driver] = await Promise.all([getRootLocale(), requireDriver()]);
  const t = driverDictionaries[lang];
  const home = await getDriverHome(driver.id);
  const arabicScript = lang === "ar" || lang === "ur";
  const name = (x: { nameAr: string; nameEn: string }) => (arabicScript ? x.nameAr : x.nameEn);
  const time = (d: Date) =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-SA" : lang, { hour: "numeric", minute: "2-digit", timeZone: "Asia/Riyadh" }).format(d);

  const task = home.maintenanceTask;
  // Workshop names exist in Arabic and English only.
  const byLocale = (x: { nameAr: string; nameEn: string }) => (lang === "ar" ? x.nameAr : x.nameEn);
  const day = (d: Date) =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-SA-u-ca-gregory" : lang, { weekday: "long", day: "numeric", month: "short", timeZone: "Asia/Riyadh" }).format(d);

  // One shipment is "now": the one in progress, else the next one to start.
  // The list is the vehicle's route, in stop order.
  const open = home.trips.filter((tr) => tr.status === "assigned" || tr.status === "in_progress");
  const current = open.find((tr) => tr.status === "in_progress") ?? open[0] ?? null;

  return (
    <div className="flex flex-col gap-5">
      {home.vehicle && (
        <Card render={<section />}>
          <CardContent className="flex items-center justify-between">
          <div>
            <p className="text-caption text-tertiary">{t.myVehicle}</p>
            <p className="font-semibold">
              {home.vehicle.make} {home.vehicle.model}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <PlateNumber letters={home.vehicle.plateLetters} number={home.vehicle.plateNumber} className="text-body" />
            <Link prefetch={false}
              href={`/${lang}/driver/fuel`}
              aria-label={t.fuelLog.title}
              className="flex h-11 items-center gap-1.5 rounded-xl border-medium px-3 text-body-strong hover:border-brand"
            >
              <Fuel className="icon-size-lg" />
              {t.fuelLog.button}
            </Link>
          </div>
          </CardContent>
        </Card>
      )}

      {home.vehicle?.status === "in_maintenance" && !task && (
        <p className="flex items-center gap-2 rounded-xl bg-info-solid/10 p-3 text-info">
          <Wrench className="icon-size-lg shrink-0" />
          {t.inWorkshop}
        </p>
      )}

      {task && (
        <MaintenanceTask
          task={task}
          workshopName={task.workshop && byLocale(task.workshop)}
          day={task.scheduledAt && day(task.scheduledAt)}
          title={lang === "ar" ? task.titleAr : task.titleEn}
          labels={{ ...t.maintenance, yes: t.yes, no: t.no, send: t.send }}
        />
      )}

      {current && (
        <section className="rounded-2xl border-medium border-brand bg-brand-subtle p-4">
          <p className="text-caption font-semibold text-brand uppercase">{t.now}</p>
          <p className="mt-1 text-title">
            <span dir="ltr" className="text-body-strong text-tertiary">
              SH-{current.number}
            </span>{" "}
            {name({ nameAr: current.customerAr, nameEn: current.customerEn })}
          </p>
          {current.pickupId && current.pickup && (
            <p className="mt-1 text-body text-tertiary">
              {t.pickup}: {name(current.pickup)}
            </p>
          )}
          <p className="mt-1 flex items-center gap-1.5 text-tertiary">
            <MapPin className="icon-size-md" />
            {current.place && name(current.place)}
          </p>
          {current.addressNote && <p className="mt-1 text-body text-tertiary">{current.addressNote}</p>}
          <p className="mt-1 text-body text-tertiary" dir="ltr">
            {time(current.windowStart)} – {time(current.windowEnd)}
          </p>
          <div className="mt-4">
            <TripButton tripId={current.id} status={current.status} labels={{ start: t.start, deliver: t.deliver }} />
            {current.status === "in_progress" && <CantDeliver tripId={current.id} labels={t} />}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-semibold">{t.trips}</h2>
        {home.trips.length === 0 ? (
          <p className="text-tertiary">{t.noTrips}</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {home.trips.map((tr) => {
              const done = tr.status === "delivered";
              return (
                <li
                  key={tr.id}
                  className={cn("flex items-center gap-3 rounded-xl border p-3", done && "opacity-60", tr.id === current?.id && "border-brand")}
                >
                  {done ? <CircleCheck className="icon-size-lg shrink-0 icon-success" /> : <span className="size-5 shrink-0 rounded-full border-medium" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{name({ nameAr: tr.customerAr, nameEn: tr.customerEn })}</span>
                    <span className="text-body text-tertiary">
                      <span dir="ltr">SH-{tr.number}</span> · {tr.place && name(tr.place)} · <span dir="ltr">{time(tr.windowStart)}</span>
                    </span>
                  </span>
                  <span className="text-caption text-tertiary">{done ? t.done : tr.id === current?.id ? t.now : t.next}</span>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
