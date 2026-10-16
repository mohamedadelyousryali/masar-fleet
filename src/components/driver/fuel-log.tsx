"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import jsQR from "jsqr";
import { Camera, CircleCheck, MapPin, RotateCcw } from "lucide-react";
import { driverFuelLogAction } from "@/server/actions";
import type { FuelType } from "@/db/schema";
import { OFFICIAL_PRICE_SAR } from "@/domain/fuel/anomaly";
import { parseZatcaQr, type ZatcaInvoice } from "@/domain/fuel/zatca-qr";
import type { DriverDictionary } from "@/i18n/driver-dictionary";
import { fill } from "@/i18n/fill";
import { cn } from "@/lib/utils";
import { useAction } from "@/lib/use-action";

// Not in every browser's DOM types yet.
type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
declare global {
  interface Window {
    BarcodeDetector?: new (o: { formats: string[] }) => Detector;
  }
}

const SCAN_EVERY_MS = 250;

type Shot = { photo: string; qr: string | null; invoice: ZatcaInvoice | null };

// Fuel Flow 5 (docs/ux/fuel.md): the camera opens on the receipt, the QR is
// read on its own and the same frame is kept as the receipt photo. The driver
// checks the summary and sends; nothing to type. A QR that won't read: the
// photo alone goes, and the office reads it.
export function FuelLog({ t, fuelType }: { t: DriverDictionary; fuelType: FuelType }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [camera, setCamera] = useState<"starting" | "on" | "off">("starting");
  const [shot, setShot] = useState<Shot | null>(null);
  const [wrongQr, setWrongQr] = useState(false);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [sent, setSent] = useState(false);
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

  // The current video frame, drawn to the canvas.
  const grab = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth) return null;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(video, 0, 0);
    return { canvas, ctx };
  }, []);

  // Camera on and scanning while there's no shot yet.
  useEffect(() => {
    if (shot) return;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const detector = window.BarcodeDetector ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null;

    const read = async (): Promise<string | null> => {
      const g = grab();
      if (!g) return null;
      if (detector) {
        const [hit] = await detector.detect(g.canvas).catch(() => []);
        return hit?.rawValue ?? null;
      }
      const img = g.ctx.getImageData(0, 0, g.canvas.width, g.canvas.height);
      return jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" })?.data ?? null;
    };

    const tick = async () => {
      if (stopped) return;
      const text = await read();
      if (stopped) return;
      if (text) {
        const invoice = parseZatcaQr(text);
        if (invoice) {
          setShot({ photo: canvasRef.current!.toDataURL("image/jpeg", 0.7), qr: text, invoice });
          return;
        }
        setWrongQr(true);
      }
      timer = setTimeout(tick, SCAN_EVERY_MS);
    };

    if (!navigator.mediaDevices) {
      timer = setTimeout(() => setCamera("off"));
      return () => clearTimeout(timer);
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false })
      .then(async (s) => {
        if (stopped) return s.getTracks().forEach((x) => x.stop());
        stream = s;
        const video = videoRef.current!;
        video.srcObject = s;
        await video.play().catch(() => {});
        setCamera("on");
        tick();
      })
      .catch(() => setCamera("off"));

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((x) => x.stop());
    };
  }, [shot, grab]);

  // The QR won't read: keep the frame on screen, or a picked photo.
  const photoOnly = () => {
    if (camera !== "on") return fileRef.current?.click();
    if (grab()) setShot({ photo: canvasRef.current!.toDataURL("image/jpeg", 0.7), qr: null, invoice: null });
  };
  const fromFile = (file: File | undefined) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => setShot({ photo: String(r.result), qr: null, invoice: null });
    r.readAsDataURL(file);
  };

  const rescan = () => {
    setWrongQr(false);
    setCamera("starting");
    setShot(null);
  };

  const send = () =>
    run(() => driverFuelLogAction({ qr: shot?.qr ?? null, phoneLat: pos?.lat ?? null, phoneLng: pos?.lng ?? null }), {
      failure: (r) => ({ no_vehicle: tf.noVehicle, bad_qr: tf.badQr, too_old: tf.tooOld, duplicate: tf.duplicate })[r.code as string],
      onDone: () => setSent(true),
    });

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <CircleCheck className="size-16 icon-success" />
        <p className="text-xl font-semibold">{tf.sent}</p>
        <Link prefetch={false} href={`/${lang}/driver`} className="text-brand underline">
          {t.today}
        </Link>
      </div>
    );
  }

  const inv = shot?.invoice;
  const num = (n: number, digits = 2) => new Intl.NumberFormat(lang, { maximumFractionDigits: digits }).format(n);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">{tf.title}</h1>

      <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-black">
        {shot ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local data URL
          <img src={shot.photo} alt="" className="size-full object-cover" />
        ) : (
          <>
            <video ref={videoRef} muted playsInline className={cn("size-full object-cover", camera !== "on" && "hidden")} />
            {camera === "on" && (
              <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
                <div className="relative size-56">
                  {["start-0 top-0 border-s-thick border-t-thick rounded-ss-2xl", "end-0 top-0 border-e-thick border-t-thick rounded-se-2xl", "start-0 bottom-0 border-s-thick border-b-thick rounded-es-2xl", "end-0 bottom-0 border-e-thick border-b-thick rounded-ee-2xl"].map((c) => (
                    <span key={c} className={cn("absolute size-10 border-white", c)} />
                  ))}
                  <span className="absolute inset-x-4 top-1/2 h-0.5 animate-pulse bg-brand-solid/80" />
                </div>
              </div>
            )}
            {camera === "off" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white/80">
                <Camera className="size-10" />
                <p>{tf.noCamera}</p>
              </div>
            )}
          </>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {!shot && (
        <>
          <p className={cn("text-center", wrongQr ? "text-danger" : "text-tertiary")}>{wrongQr ? tf.badQr : tf.scanHint}</p>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => fromFile(e.target.files?.[0])} />
          <button onClick={photoOnly} className="flex h-14 items-center justify-center gap-2 rounded-2xl border-medium text-base font-medium">
            <Camera className="icon-size-lg" />
            {tf.photoOnly}
          </button>
        </>
      )}

      {shot && (
        <>
          {inv ? (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl border-medium p-4 text-lg">
              <dt className="text-tertiary">{tf.station}</dt>
              <dd className="truncate font-medium">{inv.seller}</dd>
              <dt className="text-tertiary">{tf.amount}</dt>
              <dd className="font-semibold tabular-nums">{num(inv.totalSar)} SAR</dd>
              <dt className="text-tertiary">{tf.time}</dt>
              <dd className="tabular-nums">{new Intl.DateTimeFormat(lang, { timeStyle: "short" }).format(inv.at)}</dd>
              <dd className="col-span-2 text-2xl font-semibold tabular-nums text-brand">
                {fill(tf.liters, { n: num(inv.totalSar / OFFICIAL_PRICE_SAR[fuelType], 0) })}
              </dd>
            </dl>
          ) : (
            <p className="rounded-2xl border-medium p-4 text-center">{tf.photoReady}</p>
          )}
          <p className={cn("flex items-center gap-1.5 text-sm", pos ? "text-success" : "text-tertiary")}>
            <MapPin className="icon-size-md" />
            {pos ? tf.located : tf.noLocation}
          </p>
          <div className="grid grid-cols-[auto_1fr] gap-3">
            <button onClick={rescan} aria-label={tf.rescan} title={tf.rescan} className="grid size-14 place-items-center rounded-2xl border-medium">
              <RotateCcw className="icon-size-xl" />
            </button>
            <button onClick={send} disabled={pending} className="h-14 rounded-2xl bg-brand-solid text-lg font-semibold text-on-brand disabled:opacity-50">
              {tf.send}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
