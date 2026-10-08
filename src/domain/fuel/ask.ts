// "Contact driver" on the Fuel page: the first message asks about the
// fill's first reason, in the driver's language (a template, so it's
// translated). Every message about a fill carries its id, so the panel and
// the Messages page can tie the conversation back to it.
import type { FuelTransaction, FuelType } from "@/db/schema";
import type { TemplateKey } from "@/domain/messages/templates";
import type { FuelFlag } from "./anomaly";

const FUEL_NAME: Record<FuelType, { ar: string; en: string }> = {
  diesel: { ar: "ديزل", en: "diesel" },
  gasoline_91: { ar: "بنزين ٩١", en: "petrol 91" },
  gasoline_95: { ar: "بنزين ٩٥", en: "petrol 95" },
};

type Fill = Pick<FuelTransaction, "id" | "at" | "liters" | "stationNameAr" | "stationNameEn">;

// What ties a message to a fill: the fill's id and when it happened.
export const fillTag = (tx: Pick<FuelTransaction, "id" | "at">) => ({ txId: tx.id, fillAt: tx.at.toISOString() });

export function fillQuestion(tx: Fill, flags: FuelFlag[]): { key: TemplateKey; params: Record<string, string> } | null {
  const f = flags[0];
  if (!f) return null;
  const params: Record<string, string> = {
    ...fillTag(tx),
    date: tx.at.toISOString().slice(0, 10),
    station_ar: tx.stationNameAr,
    station_en: tx.stationNameEn,
    liters: String(Math.round(tx.liters)),
  };
  switch (f.kind) {
    case "over_tank":
      return { key: "fuel_ask_over_tank", params: { ...params, tank: String(f.tankLiters) } };
    case "location_mismatch":
      return { key: "fuel_ask_location_mismatch", params: { ...params, km: (f.distanceM / 1000).toFixed(1) } };
    case "high_consumption":
      return { key: "fuel_ask_high_consumption", params };
    case "wrong_fuel":
      return {
        key: "fuel_ask_wrong_fuel",
        params: {
          ...params,
          fuel_ar: FUEL_NAME[f.fuel].ar,
          fuel_en: FUEL_NAME[f.fuel].en,
          expected_ar: FUEL_NAME[f.expected].ar,
          expected_en: FUEL_NAME[f.expected].en,
        },
      };
    case "repeat_fill":
      return { key: "fuel_ask_repeat_fill", params: { ...params, min: String(f.minutes) } };
  }
}
