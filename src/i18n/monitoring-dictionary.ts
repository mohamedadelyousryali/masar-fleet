// Copy for the Monitoring flows (docs/ux/monitoring.md): Live map, vehicle
// profile tabs, Drivers. Arabic is typed against English, so a missing key
// is a compile error.
import type { Locale } from "./config";

const en = {
  map: {
    openIncident: "Open incident",
    messageDriver: "Message driver",
    searchHint: "Plate, vehicle or driver",
    branch: "Branch",
    vehicleState: "Vehicle status",
  },
  window: "Last 30 days",
  fuel: {
    fills: "Fill-ups",
    liters: "Litres",
    sar: "SAR",
    per100: "L/100 km",
    per100Hint: "Estimated from the odometer between fill-ups.",
    when: "Date",
    driver: "Driver",
    station: "Station",
    odometer: "Odometer",
    check: "Check",
    checkWaiting: "Check · waiting",
    checkDone: "Check · {verdict}",
    empty: "No fill-ups in the last 30 days.",
    all: "All fuel",
  },
  maintenance: {
    reports: "Open reports from drivers",
    reportBy: "Reported by {name}",
    openWo: "Open work order",
    workOrders: "Work orders",
    number: "Number",
    title: "Work",
    workshop: "Workshop",
    status: "Status",
    cost: "Cost",
    dates: "Opened / closed",
    empty: "No work orders for this vehicle yet.",
    all: "All maintenance",
  },
  costs: {
    fuel: "Fuel",
    maintenance: "Maintenance",
    total: "Total",
    perKm: "Cost per km",
    km: "{km} km driven",
    unknownKm: "Km driven isn't known yet (needs two fill-ups).",
    maintenanceHint: "Work orders closed in the window.",
    reports: "Fleet-wide costs and downloads are in Reports.",
    openReports: "Open Reports",
  },
  drivers: {
    searchHint: "Name, phone or plate",
    status: "Status",
    branch: "Branch",
    docs: "Documents",
  },
  driverDocs: {
    title: "Documents",
    number: "Number",
    expires: "Expires",
    renew: "Renew",
    empty: "No documents on file.",
  },
};

export type MonitoringDictionary = typeof en;

const ar: MonitoringDictionary = {
  map: {
    openIncident: "بلاغ مفتوح",
    messageDriver: "راسل السائق",
    searchHint: "اللوحة أو المركبة أو السائق",
    branch: "الفرع",
    vehicleState: "حالة المركبة",
  },
  window: "آخر ٣٠ يومًا",
  fuel: {
    fills: "تعبئات",
    liters: "لترات",
    sar: "ريال",
    per100: "لتر/١٠٠ كم",
    per100Hint: "تقدير من قراءة العداد بين التعبئات.",
    when: "التاريخ",
    driver: "السائق",
    station: "المحطة",
    odometer: "العداد",
    check: "فحص",
    checkWaiting: "فحص · بانتظار القرار",
    checkDone: "فحص · {verdict}",
    empty: "لا توجد تعبئات في آخر ٣٠ يومًا.",
    all: "كل الوقود",
  },
  maintenance: {
    reports: "بلاغات مفتوحة من السائقين",
    reportBy: "أبلغ عنه {name}",
    openWo: "فتح أمر عمل",
    workOrders: "أوامر العمل",
    number: "الرقم",
    title: "العمل",
    workshop: "الورشة",
    status: "الحالة",
    cost: "التكلفة",
    dates: "الفتح / الإغلاق",
    empty: "لا توجد أوامر عمل لهذه المركبة بعد.",
    all: "كل الصيانة",
  },
  costs: {
    fuel: "الوقود",
    maintenance: "الصيانة",
    total: "الإجمالي",
    perKm: "التكلفة لكل كم",
    km: "{km} كم مقطوعة",
    unknownKm: "المسافة المقطوعة غير معروفة بعد (تحتاج تعبئتين).",
    maintenanceHint: "أوامر العمل المغلقة خلال الفترة.",
    reports: "تكاليف الأسطول كاملة والتنزيلات في التقارير.",
    openReports: "فتح التقارير",
  },
  drivers: {
    searchHint: "الاسم أو الجوال أو اللوحة",
    status: "الحالة",
    branch: "الفرع",
    docs: "المستندات",
  },
  driverDocs: {
    title: "المستندات",
    number: "الرقم",
    expires: "ينتهي",
    renew: "تجديد",
    empty: "لا توجد مستندات مسجلة.",
  },
};

export function getMonitoringDictionary(locale: Locale): MonitoringDictionary {
  return locale === "ar" ? ar : en;
}
