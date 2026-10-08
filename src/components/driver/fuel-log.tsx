"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Camera, CircleCheck, MapPin } from "lucide-react";
import { driverFuelLogAction } from "@/server/actions";
import type { FuelType } from "@/db/schema";
import type { DriverDictionary } from "@/i18n/driver-dictionary";
import { cn } from "@/lib/utils";
import { useAction } from "@/lib/use-action";

const FUELS: FuelType[] = ["diesel", "gasoline_91", "gasoline_95"];

// Fuel Flow 3 (docs/ux/fuel.md): a fill paid in cash or on a card the
// company can't export. Three numbers, the fuel, a receipt photo. The phone's
// position stands for the station, so the office can check the location.
export function FuelLog({ t, odometerKm, fuelType }: { t: DriverDictionary; odometerKm: number; fuelType: FuelType }) {
  const [liters, setLiters] = useState("");
  const [amount, setAmount] = useState("");
  const [odo, setOdo] = useState(String(Math.round(odometerKm)));
  const [fuel, setFuel] = useState<FuelType>(fuelType);
  const [station, setStation] = useState("");
  const [receipt, setReceipt] = useState(false);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [sent, setSent] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { pending, run } = useAction();
  const { lang } = useParams<{ lang: string }>();
  const tf = t.fuelLog;

  useEffect(() => {
    if (!("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setPos(null),
      { enableHighAccuracy: true, timeout: 10_000 }
    );
  }, []);

  const n = (x: string) => Number(x.replace(",", "."));
  const ready = n(liters) > 0 && n(amount) > 0 && n(odo) > 0;

  const send = () =>
    run(
      () =>
        driverFuelLogAction({
          liters: n(liters),
          amountSar: n(amount),
          odometerKm: n(odo),
          fuelType: fuel,
          station,
          hasReceipt: receipt,
          phoneLat: pos?.lat ?? null,
          phoneLng: pos?.lng ?? null,
        }),
      { failure: (r) => (r.code === "no_vehicle" ? tf.noVehicle : r.code === "bad_number" ? tf.badNumber : undefined), onDone: () => setSent(true) }
    );

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <CircleCheck className="size-16 text-success" />
        <p className="text-xl font-semibold">{tf.sent}</p>
        <Link href={`/${lang}/driver`} className="text-primary underline">
          {t.today}
        </Link>
      </div>
    );
  }

  const field = "h-14 w-full rounded-2xl border-2 bg-background px-4 text-lg tabular-nums focus:border-primary focus:outline-none";
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">{tf.title}</h1>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">{tf.liters}</span>
          <input inputMode="decimal" dir="ltr" value={liters} onChange={(e) => setLiters(e.target.value)} className={field} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">{tf.amount}</span>
          <input inputMode="decimal" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} className={field} />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-muted-foreground">{tf.odometer}</span>
        <input inputMode="numeric" dir="ltr" value={odo} onChange={(e) => setOdo(e.target.value)} className={field} />
      </label>
      <div className="flex flex-col gap-1">
        <span className="text-sm text-muted-foreground">{tf.fuel}</span>
        <div className="grid grid-cols-3 gap-2" role="radiogroup">
          {FUELS.map((f) => (
            <button
              key={f}
              role="radio"
              aria-checked={fuel === f}
              onClick={() => setFuel(f)}
              className={cn("h-12 rounded-2xl border-2 font-medium", fuel === f && "border-primary bg-brand-subtle text-brand-text")}
            >
              {tf.fuels[f]}
            </button>
          ))}
        </div>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-muted-foreground">{tf.station}</span>
        <input value={station} onChange={(e) => setStation(e.target.value)} maxLength={80} className={field} />
      </label>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={() => setReceipt(true)} />
      <button
        onClick={() => fileRef.current?.click()}
        className={cn("flex h-16 items-center justify-center gap-3 rounded-2xl border-2 text-lg", receipt && "border-success text-success")}
      >
        {receipt ? <CircleCheck className="size-6" /> : <Camera className="size-6" />}
        {receipt ? tf.receiptTaken : tf.receipt}
      </button>
      <p className={cn("flex items-center gap-1.5 text-sm", pos ? "text-success" : "text-muted-foreground")}>
        <MapPin className="size-4" />
        {pos ? tf.located : tf.noLocation}
      </p>
      <button
        onClick={send}
        disabled={!ready || pending}
        className="h-14 rounded-2xl bg-primary text-lg font-semibold text-primary-foreground disabled:opacity-50"
      >
        {t.send}
      </button>
    </div>
  );
}
