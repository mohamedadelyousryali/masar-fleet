// The fixed lists the New WO form picks from, so every fault reads the same
// way on the board and in reports: a system, then what's wrong with it.
// "other" in either list needs a note. Pure: no database here.
import { serviceOfTitle, type ServiceKey } from "./preventive";
import type { IssueCategory } from "@/db/schema";

type Label = { ar: string; en: string };

export const OTHER = "other";

export const SYSTEMS: { key: string; label: Label; symptoms: { key: string; label: Label }[] }[] = [
  {
    key: "engine",
    label: { ar: "محرك", en: "Engine" },
    symptoms: [
      { key: "no_start", label: { ar: "لا يدور", en: "Won't start" } },
      { key: "noise", label: { ar: "صوت غريب", en: "Strange noise" } },
      { key: "smoke", label: { ar: "دخان", en: "Smoke" } },
      { key: "weak", label: { ar: "ضعف في السحب", en: "Low power" } },
      { key: "warning_light", label: { ar: "لمبة المحرك", en: "Engine light on" } },
      { key: "oil_leak", label: { ar: "تسريب زيت", en: "Oil leak" } },
    ],
  },
  {
    key: "transmission",
    label: { ar: "ناقل الحركة", en: "Transmission" },
    symptoms: [
      { key: "hard_shift", label: { ar: "تعشيق صعب", en: "Hard shifting" } },
      { key: "jerk", label: { ar: "رجّة", en: "Jerking" } },
      { key: "leak", label: { ar: "تسريب", en: "Leak" } },
    ],
  },
  {
    key: "brakes",
    label: { ar: "فرامل", en: "Brakes" },
    symptoms: [
      { key: "squeal", label: { ar: "صوت / صفير", en: "Noise / squeal" } },
      { key: "weak", label: { ar: "ضعف", en: "Weak" } },
      { key: "vibration", label: { ar: "اهتزاز", en: "Vibration" } },
      { key: "soft_pedal", label: { ar: "الدواسة نازلة", en: "Soft pedal" } },
    ],
  },
  {
    key: "tires",
    label: { ar: "إطارات", en: "Tires" },
    symptoms: [
      { key: "puncture", label: { ar: "بنشر", en: "Puncture" } },
      { key: "wear", label: { ar: "تآكل", en: "Worn" } },
      { key: "alignment", label: { ar: "اهتزاز / ميزانية", en: "Vibration / alignment" } },
    ],
  },
  {
    key: "electrical",
    label: { ar: "كهرباء", en: "Electrical" },
    symptoms: [
      { key: "battery", label: { ar: "بطارية", en: "Battery" } },
      { key: "lights", label: { ar: "أنوار", en: "Lights" } },
      { key: "dashboard", label: { ar: "طبلون / حساسات", en: "Dashboard / sensors" } },
      { key: "charging", label: { ar: "لا يشحن", en: "Not charging" } },
    ],
  },
  {
    key: "cooling",
    label: { ar: "تكييف / تبريد", en: "AC / cooling" },
    symptoms: [
      { key: "ac_weak", label: { ar: "التكييف لا يبرد", en: "AC not cooling" } },
      { key: "overheat", label: { ar: "الحرارة ترتفع", en: "Overheating" } },
      { key: "coolant_leak", label: { ar: "تسريب ماء", en: "Coolant leak" } },
    ],
  },
  {
    key: "body",
    label: { ar: "هيكل", en: "Body" },
    symptoms: [
      { key: "dent", label: { ar: "صدمة", en: "Dent / damage" } },
      { key: "glass", label: { ar: "زجاج", en: "Glass" } },
      { key: "doors", label: { ar: "أبواب / أقفال", en: "Doors / locks" } },
    ],
  },
  { key: OTHER, label: { ar: "أخرى", en: "Other" }, symptoms: [] },
];

export const OTHER_LABEL: Label = { ar: "أخرى", en: "Other" };

export const systemByKey = (key: string | null) => SYSTEMS.find((x) => x.key === key) ?? null;

export function faultLabel(system: string | null, symptom: string | null): Label | null {
  const sys = systemByKey(system);
  if (!sys) return null;
  const sym = sys.symptoms.find((x) => x.key === symptom);
  if (!sym) return sys.label;
  return { ar: `${sys.label.ar}: ${sym.label.ar}`, en: `${sys.label.en}: ${sym.label.en}` };
}

// A fault's title is what was picked: "Brakes: Noise / squeal".
export function faultTitle(system: string, symptom: string | null): Label {
  if (system === OTHER) return { ar: "عطل آخر", en: "Other fault" };
  return faultLabel(system, symptom === OTHER ? null : symptom) ?? { ar: "عطل", en: "Fault" };
}

// A driver's report category → the system it starts the form on.
export const SYSTEM_OF_CATEGORY: Partial<Record<IssueCategory, string>> = {
  engine: "engine",
  fuel_system: "engine",
  brakes: "brakes",
  tire: "tires",
  accident: "body",
  other: OTHER,
};

// The services a work order covers: picked on the form, or (older orders)
// read from the title.
export function servicesOf(w: { serviceKeys?: string[] | null; titleAr: string; titleEn: string }): ServiceKey[] {
  if (w.serviceKeys?.length) return w.serviceKeys as ServiceKey[];
  const key = serviceOfTitle(w.titleAr, w.titleEn);
  return key ? [key] : [];
}

export const isPreventive = (w: { kind?: string | null; serviceKeys?: string[] | null; titleAr: string; titleEn: string }) =>
  w.kind ? w.kind === "preventive" : servicesOf(w).length > 0;
