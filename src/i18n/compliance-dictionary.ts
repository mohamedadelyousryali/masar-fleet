// Copy for the Compliance flows (docs/ux/compliance.md) on top of
// t.compliance. Arabic is typed against English, so a missing key is a
// compile error.
import type { Locale } from "./config";

const en = {
  renewing: "In renewal",
  renewingBy: "In renewal · {name}",
  renewingSince: "{name} · started {when}",
  startedBy: "Renewal started by {name} {when}",
  download: "Download",
  csv: {
    file: "expiry-tracker",
    document: "Document",
    number: "Number",
    owner: "Vehicle / driver",
    expires: "Expires",
    hijri: "Hijri",
    days: "Days left",
    status: "Status",
    renewingBy: "In renewal by",
  },
  page: {
    tiles: {
      blockedVehicles: "Blocked vehicles",
      blockedDrivers: "Blocked drivers",
      due: "Expiring within 30 days",
      renewing: "In renewal",
    },
    ofVehicles: "of {n} vehicles",
    ofDrivers: "of {n} drivers",
    dueSplit: "{v} vehicle · {d} driver documents",
    expiredNow: "+ {n} already expired",
    renewingHint: "Started, awaiting the new date",
    tabs: { action: "Needs action", all: "All documents" },
    filters: { when: "Expiry", who: "For", type: "Document", branch: "Branch" },
    when: { expired: "Expired", d30: "Within 30 days", d60: "Within 60 days", d90: "Within 90 days", renewing: "In renewal" },
    search: "Plate, driver or number",
    item: "Item",
    waslItem: "WASL signal",
    actionEmpty: "Nothing needs action. Every vehicle and driver is compliant.",
  },
  canWork: {
    title: "Can it work?",
    clear: "{who} can take trips.",
    blocked: "{who} is still blocked by:",
    fix: "Fix",
    wasl: "WASL card",
  },
  history: {
    title: "History",
    empty: "No renewals recorded yet.",
    started: "Renewal started",
    renewed: "Renewed",
    by: "by {name}",
    system: "system",
    range: "Valid until {from} → {to}",
    number: "New number {number}",
  },
};

export type ComplianceDictionary = typeof en;

const ar: ComplianceDictionary = {
  renewing: "قيد التجديد",
  renewingBy: "قيد التجديد · {name}",
  renewingSince: "{name} · بدأ {when}",
  startedBy: "بدأ {name} التجديد {when}",
  download: "تنزيل",
  csv: {
    file: "متابعة-الانتهاء",
    document: "المستند",
    number: "الرقم",
    owner: "المركبة / السائق",
    expires: "ينتهي",
    hijri: "هجري",
    days: "الأيام المتبقية",
    status: "الحالة",
    renewingBy: "قيد التجديد لدى",
  },
  page: {
    tiles: {
      blockedVehicles: "مركبات موقوفة",
      blockedDrivers: "سائقون موقوفون",
      due: "ينتهي خلال ٣٠ يومًا",
      renewing: "قيد التجديد",
    },
    ofVehicles: "من {n} مركبة",
    ofDrivers: "من {n} سائق",
    dueSplit: "{v} للمركبات · {d} للسائقين",
    expiredNow: "+ {n} منتهية بالفعل",
    renewingHint: "بدأ التجديد، بانتظار التاريخ الجديد",
    tabs: { action: "يحتاج إجراء", all: "كل الوثائق" },
    filters: { when: "الانتهاء", who: "الفئة", type: "الوثيقة", branch: "الفرع" },
    when: { expired: "منتهية", d30: "خلال ٣٠ يومًا", d60: "خلال ٦٠ يومًا", d90: "خلال ٩٠ يومًا", renewing: "قيد التجديد" },
    search: "اللوحة أو السائق أو الرقم",
    item: "البند",
    waslItem: "إرسال وصل",
    actionEmpty: "لا شيء يحتاج إجراء. كل المركبات والسائقين ممتثلون.",
  },
  canWork: {
    title: "هل يمكنها العمل؟",
    clear: "{who}: جاهز لأخذ رحلات.",
    blocked: "{who}: لا يزال محظورًا بسبب:",
    fix: "معالجة",
    wasl: "بطاقة وصل",
  },
  history: {
    title: "السجل",
    empty: "لم يُسجَّل أي تجديد بعد.",
    started: "بدأ التجديد",
    renewed: "جُدِّد",
    by: "بواسطة {name}",
    system: "النظام",
    range: "صالح حتى {from} ← {to}",
    number: "الرقم الجديد {number}",
  },
};

export function getComplianceDictionary(locale: Locale): ComplianceDictionary {
  return locale === "ar" ? ar : en;
}
