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
    tiles: { blockedVehicles: "Blocked vehicles", blockedDrivers: "Blocked drivers", due: "Documents to renew" },
    tabs: { vehicles: "Vehicles", drivers: "Drivers" },
    sections: {
      vehicles: { blocked: "Blocked", action: "Needs action", valid: "Compliant" },
      drivers: { blocked: "Blocked", action: "Needs action", valid: "Compliant" },
    },
    filters: { branch: "Branch" },
    search: "Plate or driver",
    vehicle: "Vehicle",
    driver: "Driver",
    issues: "What needs fixing",
    nextExpiry: "Next: {doc} in {days} days",
    noDocs: "No documents",
    show: "Show",
    hide: "Hide",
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
    tiles: { blockedVehicles: "مركبات موقوفة", blockedDrivers: "سائقون موقوفون", due: "وثائق تحتاج تجديدًا" },
    tabs: { vehicles: "المركبات", drivers: "السائقون" },
    sections: {
      vehicles: { blocked: "موقوفة", action: "تحتاج إجراء", valid: "سليمة" },
      drivers: { blocked: "موقوفون", action: "يحتاجون إجراء", valid: "سليمون" },
    },
    filters: { branch: "الفرع" },
    search: "اللوحة أو اسم السائق",
    vehicle: "المركبة",
    driver: "السائق",
    issues: "ما يحتاج معالجة",
    nextExpiry: "الأقرب: {doc} بعد {days} يومًا",
    noDocs: "لا توجد وثائق",
    show: "عرض",
    hide: "إخفاء",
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
