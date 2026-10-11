// The demo company, as plain data. Pure: no database here.
// `buildSeed(now)` is deterministic (seeded random), so every reset gives the
// same fleet and the case-study screenshots stay reproducible. Runners:
//   src/db/seed.ts              → writes it (PGlite or DATABASE_URL)
//   scripts/export-seed-sql.ts  → prints it as SQL (for the Supabase connector)
import * as s from "./schema";
import { blocksVehicle, expiryStatus } from "../domain/compliance/expiry";
import { TYPE_BASELINE_L100 } from "../domain/fuel/anomaly";
import { fillQuestion, fillTag } from "../domain/fuel/ask";
import {
  buildDayPlan,
  riyadhDayStart,
  dispatcherByBranch,
  queueEvents,
} from "../domain/dispatch/day-plan";
import { blocksNewTrips } from "../domain/incident/silence";
import { waslLink } from "../integrations/wasl";
import { silentSinceFor } from "../simulator/engine";

// ---------- deterministic random ----------
let seed = 20260925;
function rand() {
  // mulberry32
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min: number, max: number) =>
  Math.floor(rand() * (max - min + 1)) + min;
const pick = <T>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
const pad = (n: number, len: number) => String(n).padStart(len, "0");

// ---------- reference data ----------

const BRANCHES: s.Branch[] = [
  {
    id: "ruh",
    nameAr: "الرياض",
    nameEn: "Riyadh",
    city: "riyadh",
    lat: 24.7136,
    lng: 46.6753,
  },
  {
    id: "jed",
    nameAr: "جدة",
    nameEn: "Jeddah",
    city: "jeddah",
    lat: 21.4858,
    lng: 39.1925,
  },
  {
    id: "dmm",
    nameAr: "الدمام",
    nameEn: "Dammam",
    city: "dammam",
    lat: 26.4207,
    lng: 50.0888,
  },
];
// How many vehicles each branch runs (40 total).
const BRANCH_SIZE: Record<string, number> = { ruh: 18, jed: 13, dmm: 9 };

const MODELS = [
  {
    type: "heavy_truck",
    make: "Mercedes-Benz",
    model: "Actros 1845",
    tank: 400,
    cap: 18000,
    weight: 3,
  },
  {
    type: "heavy_truck",
    make: "Volvo",
    model: "FH 460",
    tank: 450,
    cap: 20000,
    weight: 2,
  },
  {
    type: "light_truck",
    make: "Isuzu",
    model: "NPR",
    tank: 100,
    cap: 4000,
    weight: 5,
  },
  {
    type: "light_truck",
    make: "Hino",
    model: "300",
    tank: 100,
    cap: 4500,
    weight: 4,
  },
  {
    type: "light_truck",
    make: "Mitsubishi Fuso",
    model: "Canter",
    tank: 100,
    cap: 4000,
    weight: 2,
  },
  {
    type: "van",
    make: "Hyundai",
    model: "H100",
    tank: 65,
    cap: 1000,
    weight: 4,
  },
  {
    type: "van",
    make: "Toyota",
    model: "Hiace",
    tank: 70,
    cap: 1200,
    weight: 3,
  },
  {
    type: "pickup",
    make: "Toyota",
    model: "Hilux",
    tank: 80,
    cap: 900,
    weight: 4,
  },
  {
    type: "pickup",
    make: "Nissan",
    model: "Navara",
    tank: 80,
    cap: 900,
    weight: 2,
  },
] as const;
const WEIGHTED_MODELS = MODELS.flatMap((m) => Array(m.weight).fill(m));

// Letters allowed on Saudi plates.
const PLATE_LETTERS = [
  "ا",
  "ب",
  "ح",
  "د",
  "ر",
  "س",
  "ص",
  "ط",
  "ع",
  "ق",
  "ك",
  "ل",
  "م",
  "ن",
  "هـ",
  "و",
  "ى",
];

// [nameAr, nameEn, nationality, app language]
const DRIVERS: [string, string, string, s.Driver["language"]][] = [
  ["عبدالله القحطاني", "Abdullah Al-Qahtani", "SA", "ar"],
  ["فهد العتيبي", "Fahad Al-Otaibi", "SA", "ar"],
  ["سعد الشهري", "Saad Al-Shehri", "SA", "ar"],
  ["ماجد الدوسري", "Majed Al-Dosari", "SA", "ar"],
  ["تركي الحربي", "Turki Al-Harbi", "SA", "ar"],
  ["نايف المطيري", "Naif Al-Mutairi", "SA", "ar"],
  ["خالد الغامدي", "Khalid Al-Ghamdi", "SA", "ar"],
  ["بندر الزهراني", "Bandar Al-Zahrani", "SA", "ar"],
  ["سلطان العنزي", "Sultan Al-Anazi", "SA", "ar"],
  ["ياسر الشمري", "Yasser Al-Shammari", "SA", "ar"],
  ["محمد عمران", "Muhammad Imran", "PK", "ur"],
  ["آصف خان", "Asif Khan", "PK", "ur"],
  ["بلال أحمد", "Bilal Ahmed", "PK", "ur"],
  ["طارق محمود", "Tariq Mehmood", "PK", "ur"],
  ["نويد أختر", "Naveed Akhtar", "PK", "ur"],
  ["شاهد إقبال", "Shahid Iqbal", "PK", "ur"],
  ["زبير حسين", "Zubair Hussain", "PK", "ur"],
  ["كاشف علي", "Kashif Ali", "PK", "ur"],
  ["راجيش كومار", "Rajesh Kumar", "IN", "hi"],
  ["سوريش ناير", "Suresh Nair", "IN", "en"],
  ["أنيل شارما", "Anil Sharma", "IN", "hi"],
  ["فيجاي سينغ", "Vijay Singh", "IN", "hi"],
  ["مانوج ياداف", "Manoj Yadav", "IN", "hi"],
  ["عبد الرحمن شيخ", "Abdul Rahman Shaikh", "IN", "ur"],
  ["محمد رحيم الدين", "Md. Rahim Uddin", "BD", "bn"],
  ["كمال حسين", "Kamal Hossain", "BD", "bn"],
  ["جهانجير علم", "Jahangir Alam", "BD", "bn"],
  ["شفيق الإسلام", "Shafiqul Islam", "BD", "bn"],
  ["روبل ميا", "Rubel Mia", "BD", "bn"],
  ["أحمد عبد الفتاح", "Ahmed Abdelfattah", "EG", "ar"],
  ["محمود السيد", "Mahmoud El-Sayed", "EG", "ar"],
  ["مصطفى حسن", "Mostafa Hassan", "EG", "ar"],
  ["إبراهيم فوزي", "Ibrahim Fawzy", "EG", "ar"],
  ["خوسيه سانتوس", "Jose Santos", "PH", "en"],
  ["مارك ديلا كروز", "Mark Dela Cruz", "PH", "en"],
];

// One demo login per role ("Log in as…" on the landing page).
// Exported so bootstrap can add a demo user that an older database lacks.
const login = {
  passwordHash: null,
  active: true,
  failedSignIns: 0,
  lockedUntil: null,
  phone: null,
  notifyPush: true,
  notifyInApp: true,
  lastSeenAt: null,
};
export const USERS: s.User[] = [
  {
    id: "u-admin",
    nameAr: "ريم السبيعي",
    nameEn: "Reem Al-Subaie",
    role: "admin",
    branchId: null,
    email: "admin@masar.demo",
    ...login,
  },
  {
    id: "u-ops",
    nameAr: "عمر الراشد",
    nameEn: "Omar Al-Rashed",
    role: "ops_manager",
    branchId: null,
    email: "ops@masar.demo",
    ...login,
  },
  // A second Ops Manager (not on the demo sign-in screen): with two people on the team, Ops
  // incidents wait in the team queue for "Assign to me". Teams of one
  // (Dispatch, Maintenance) get theirs assigned automatically.
  {
    id: "u-ops-2",
    nameAr: "خالد العتيبي",
    nameEn: "Khalid Al-Otaibi",
    role: "ops_manager",
    branchId: "ruh",
    email: "ops2@masar.demo",
    ...login,
  },
  {
    id: "u-dispatch",
    nameAr: "سارة المالكي",
    nameEn: "Sara Al-Malki",
    role: "dispatcher",
    branchId: "ruh",
    email: "dispatch@masar.demo",
    ...login,
  },
  {
    id: "u-maint",
    nameAr: "حسن البلوي",
    nameEn: "Hassan Al-Balawi",
    role: "maintenance",
    branchId: "ruh",
    email: "maintenance@masar.demo",
    ...login,
  },
  {
    id: "u-finance",
    nameAr: "نورة الشهراني",
    nameEn: "Noura Al-Shahrani",
    role: "finance",
    branchId: null,
    email: "finance@masar.demo",
    ...login,
  },
];
// Users → Latest activity, in minutes before the seed runs.
const SEEN_MIN_AGO: Record<string, number> = {
  "u-admin": 4,
  "u-ops": 38,
  "u-ops-2": 26 * 60,
  "u-dispatch": 3 * 60,
  "u-maint": 9 * 24 * 60,
  "u-finance": 2 * 24 * 60,
};

// How past incidents ended, by type (also used by seed-history.ts): repairs
// were handed off to a work order, silent trackers came back on their own,
// fuel alerts turned out to be data errors.
export const HISTORY_OUTCOME: Record<
  s.AlertType,
  Pick<s.Incident, "closeKind" | "closeReason" | "closeNote">
> = {
  fuel_anomaly: {
    closeKind: "no_action",
    closeReason: "data_error",
    closeNote: null,
  },
  fault_code: { closeKind: "hand_off", closeReason: null, closeNote: null },
  driver_issue: { closeKind: "hand_off", closeReason: null, closeNote: null },
  tracker_offline: {
    closeKind: "auto_cleared",
    closeReason: null,
    closeNote: "tracker_back",
  },
  wasl_not_transmitting: {
    closeKind: "auto_cleared",
    closeReason: null,
    closeNote: "wasl_back",
  },
  sos: {
    closeKind: "quick_fix",
    closeReason: null,
    closeNote: "Driver called back, all fine.",
  },
  hard_impact: {
    closeKind: "no_action",
    closeReason: "pressed_by_mistake",
    closeNote: null,
  },
};
export const closedEventData = (type: s.AlertType) => {
  const o = HISTORY_OUTCOME[type];
  return { kind: o.closeKind, reason: o.closeReason, note: o.closeNote };
};

// The compliance story's cast (ids are stable because the seed is deterministic).
const STORY = {
  blockedTruck: "v-034", // Dammam heavy truck, insurance expired 4 days ago
  almostBlocked: ["v-024", "v-025"], // Jeddah light trucks, 6 and 11 days left
  blockedDriver: "dr-033", // no vehicle today; driver card expired
  // The WASL problem comes from the simulator: v-026's tracker has been
  // silent for 25 min (past the 15-min limit: an incident, not blocked
  // until 2 h), v-036's for 12 (warning).
};
const NOT_RENEWED = {
  renewalStartedAt: null,
  renewedAt: null,
  previousExpiresAt: null,
};

export function buildSeed(now: Date = new Date()) {
  seed = 20260925;
  const today = now;
  // Calendar dates as UTC midnight, so they survive the trip to a Postgres
  // "date" column unchanged in any timezone.
  const daysFromNow = (d: number) =>
    new Date(
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + d),
    );
  // Expiry: mostly comfortable, a few expiring soon, a couple already expired,
  // so the compliance screens have something real to show.
  const expiryOffset = () => {
    const r = rand();
    if (r < 0.02) return -int(1, 40); // expired
    if (r < 0.12) return int(0, 30); // expiring
    return int(31, 700);
  };

  // Vehicles
  const vehicles: s.Vehicle[] = [];
  let n = 1;
  for (const b of BRANCHES) {
    for (let i = 0; i < BRANCH_SIZE[b.id]; i++, n++) {
      const m = pick(WEIGHTED_MODELS);
      const year = int(2016, 2025);
      vehicles.push({
        id: `v-${pad(n, 3)}`,
        branchId: b.id,
        plateLetters: [
          pick(PLATE_LETTERS),
          pick(PLATE_LETTERS),
          pick(PLATE_LETTERS),
        ].join(" "),
        plateNumber: String(int(1000, 9999)),
        vin: `${m.make.slice(0, 3).toUpperCase()}${year}${pad(int(0, 99999999), 8)}`.padEnd(
          17,
          "X",
        ),
        sequenceNumber: String(int(100000000, 999999999)),
        make: m.make,
        model: m.model,
        year,
        type: m.type,
        capacityKg: m.cap,
        tankLiters: m.tank,
        fuelType:
          m.type === "van" || m.type === "pickup" ? "gasoline_91" : "diesel",
        odometerKm: (2026 - year) * int(40000, 90000) + int(0, 20000),
        status: "active",
      });
    }
  }

  // Vehicle documents
  const docs: s.Document[] = [];
  let d = 1;
  for (const v of vehicles) {
    for (const type of [
      "istimara",
      "insurance",
      "fahas",
      "operating_card",
    ] as const) {
      docs.push({
        id: `d-${pad(d++, 4)}`,
        type,
        vehicleId: v.id,
        driverId: null,
        number: String(int(10000000, 99999999)),
        expiresAt: daysFromNow(expiryOffset()),
        ...NOT_RENEWED,
      });
    }
  }

  // P5 compliance story, written over the random dates (no rand() here, so
  // nothing else in the seed shifts): ONE truck blocked by an expired
  // insurance, two vehicles a few days from being blocked (one renewal
  // already started), and every other expired critical document pushed
  // into the "expiring" window instead.
  const docOf = (vehicleId: string, type: s.DocumentType) =>
    docs.find((x) => x.vehicleId === vehicleId && x.type === type)!;
  for (const doc of docs) {
    if (blocksVehicle(doc.type, expiryStatus(doc.expiresAt, today)))
      doc.expiresAt = daysFromNow(20);
  }
  docOf(STORY.blockedTruck, "insurance").expiresAt = daysFromNow(-4);
  docOf(STORY.almostBlocked[0], "operating_card").expiresAt = daysFromNow(6);
  docOf(STORY.almostBlocked[0], "operating_card").renewalStartedAt = new Date(
    now.getTime() - 2 * 86_400_000,
  );
  docOf(STORY.almostBlocked[1], "insurance").expiresAt = daysFromNow(11);

  // Availability: an expired critical document, or a tracker that stopped
  // sending to WASL, blocks the vehicle (D6). Same rules the engine applies.
  for (const v of vehicles) {
    const expired = docs.some(
      (doc) =>
        doc.vehicleId === v.id &&
        blocksVehicle(doc.type, expiryStatus(doc.expiresAt, today)),
    );
    const lastReport =
      silentSinceFor({ id: v.id }, now.getTime()) ?? now.getTime();
    const waslDown = blocksNewTrips(
      waslLink(lastReport, now.getTime()).silentMinutes,
    );
    if (expired || waslDown) v.status = "blocked";
  }
  // A few in the workshop and one written off, for realism.
  const activeOnes = vehicles.filter((v) => v.status === "active");
  for (const v of activeOnes.slice(3, 6)) v.status = "in_maintenance";
  activeOnes[10].status = "out_of_service";

  // Drivers, spread across branches in proportion to their fleet size.
  const branchCycle = BRANCHES.flatMap((b) =>
    Array(BRANCH_SIZE[b.id]).fill(b.id),
  );
  const drivers: s.Driver[] = DRIVERS.map(
    ([nameAr, nameEn, nationality, language], i) => ({
      id: `dr-${pad(i + 1, 3)}`,
      branchId:
        branchCycle[Math.floor((i / DRIVERS.length) * branchCycle.length)],
      nameAr,
      nameEn,
      phone: `+9665${int(0, 9)}${pad(int(0, 9999999), 7)}`,
      nationality,
      language,
      status:
        rand() < 0.08 ? "on_leave" : rand() < 0.75 ? "on_duty" : "off_duty",
      score: int(58, 98),
      pinHash: null, // filled in by ensureCredentials() (src/server/bootstrap.ts)
      pinFailedTries: 0,
      pinLocked: false,
    }),
  );

  for (const dr of drivers) {
    // Saudi citizens don't have an Iqama (residency permit).
    const types: s.DocumentType[] = [
      "license",
      "driver_card",
      ...(dr.nationality === "SA" ? [] : ["iqama" as const]),
    ];
    for (const type of types) {
      docs.push({
        id: `d-${pad(d++, 4)}`,
        type,
        vehicleId: null,
        driverId: dr.id,
        number: String(int(1000000000, 2999999999)),
        expiresAt: daysFromNow(expiryOffset()),
        ...NOT_RENEWED,
      });
    }
  }

  // Driver documents: no driver with a vehicle starts the day blocked (their
  // trips are already planned). One driver without a vehicle has an expired
  // driver card, so the dashboard shows a blocked driver too.
  for (const doc of docs) {
    if (doc.driverId && doc.expiresAt < daysFromNow(0))
      doc.expiresAt = daysFromNow(3);
  }
  docs.find(
    (x) => x.driverId === STORY.blockedDriver && x.type === "driver_card",
  )!.expiresAt = daysFromNow(-9);

  // Assignments: each available driver gets one vehicle in their branch.
  // Vehicles left over are spares, which is normal in a real fleet.
  const assignments: (typeof s.driverAssignments.$inferInsert)[] = [];
  const free = new Set(
    vehicles.filter((v) => v.status !== "out_of_service").map((v) => v.id),
  );
  let a = 1;
  for (const dr of drivers.filter((x) => x.status !== "on_leave")) {
    const v = vehicles.find(
      (x) => x.branchId === dr.branchId && free.has(x.id),
    );
    if (!v) continue;
    free.delete(v.id);
    assignments.push({
      id: `a-${pad(a++, 3)}`,
      vehicleId: v.id,
      driverId: dr.id,
      startedAt: daysFromNow(-int(10, 400)),
      endedAt: null,
    });
  }

  // ---------- P3: workshops ----------
  const workshops: (typeof s.workshops.$inferInsert)[] = [
    {
      id: "ws-ruh-1",
      branchId: "ruh",
      nameAr: "ورشة المستودع - الرياض",
      nameEn: "Riyadh depot workshop",
      internal: true,
      phone: "+966115550101",
      whatsapp: "+966505550101",
      address: "المدينة الصناعية الثانية، الرياض",
      lat: 24.5617,
      lng: 46.8706,
    },
    {
      id: "ws-ruh-2",
      branchId: "ruh",
      nameAr: "مركز صيانة الشاحنات الثقيلة",
      nameEn: "Heavy Truck Service Center",
      internal: false,
      phone: "+966115550202",
      whatsapp: "+966505550202",
      address: "طريق الخرج، حي السلي، الرياض",
      lat: 24.5735,
      lng: 46.8418,
      // The dealer: first choice for these makes (Settings → Workshops).
      brands: ["Mercedes-Benz", "Volvo"],
      dealer: true,
    },
    {
      id: "ws-jed-1",
      branchId: "jed",
      nameAr: "ورشة المستودع - جدة",
      nameEn: "Jeddah depot workshop",
      internal: true,
      phone: "+966125550303",
      whatsapp: "+966505550303",
      address: "المدينة الصناعية، جدة",
      lat: 21.4089,
      lng: 39.244,
    },
    {
      id: "ws-jed-2",
      branchId: "jed",
      nameAr: "مركز الساحل للصيانة",
      nameEn: "Coastal Service Center",
      internal: false,
      phone: "+966125550404",
      whatsapp: "+966505550404",
      address: "حي الخمرة، جدة",
      lat: 21.3602,
      lng: 39.2163,
      brands: ["Isuzu", "Hino", "Mitsubishi Fuso"],
    },
    {
      id: "ws-dmm-1",
      branchId: "dmm",
      nameAr: "ورشة المستودع - الدمام",
      nameEn: "Dammam depot workshop",
      internal: true,
      phone: "+966135550505",
      whatsapp: "+966505550505",
      address: "المدينة الصناعية الثانية، الدمام",
      lat: 26.3005,
      lng: 50.0859,
    },
  ];

  // The vehicles in the workshop are there on an open work order: new
  // alerts about them go on that order instead of opening incidents.
  const REPAIRS_NOW: [string, string][] = [
    ["استبدال فحمات الفرامل", "Brake pads replacement"],
    ["إصلاح تسريب نظام التبريد", "Cooling system leak repair"],
    ["فحص ناقل الحركة", "Gearbox inspection"],
  ];
  const workOrders: (typeof s.workOrders.$inferInsert)[] = vehicles
    .filter((v) => v.status === "in_maintenance")
    .map((v, i) => {
      const [titleAr, titleEn] = REPAIRS_NOW[i % REPAIRS_NOW.length];
      const startedAt = new Date(now.getTime() - (5 + i * 7) * 3_600_000);
      return {
        id: `wo-now-${i + 1}`,
        number: 2001 + i,
        vehicleId: v.id,
        workshopId: `ws-${v.branchId}-1`,
        titleAr,
        titleEn,
        status: "in_progress",
        incidentId: null,
        createdAt: new Date(startedAt.getTime() - 2 * 3_600_000),
        startedAt,
        // Phase 2 demo: the first waits for Finance and is past its ready-by
        // date; the second has a small quote and is due in two days.
        ...(i === 0 && {
          quotePartsSar: 4_800,
          quoteLaborSar: 1_400,
          approval: "pending" as const,
          etaAt: new Date(now.getTime() - 4 * 3_600_000),
        }),
        ...(i === 1 && {
          quotePartsSar: 1_250,
          quoteLaborSar: 600,
          quotedAt: new Date(startedAt.getTime() + 2 * 3_600_000),
          etaAt: new Date(now.getTime() + 2 * 86_400_000),
        }),
        ...(i === 0 && { quotedAt: new Date(startedAt.getTime() + 3 * 3_600_000) }),
        arrivedBy: "driver" as const,
        // The cycle demo: the third is done and waits for its driver to
        // collect it (the driver home shows the pickup task).
        ...(i === 2 && {
          status: "completed" as const,
          quotePartsSar: 900,
          quoteLaborSar: 450,
          quotedAt: new Date(startedAt.getTime() + 2 * 3_600_000),
          repairStartedAt: new Date(startedAt.getTime() + 4 * 3_600_000),
          completedAt: new Date(now.getTime() - 3_600_000),
          costSar: 1_380,
          partsSar: 930,
          laborSar: 450,
          invoiceNo: "INV-24817",
        }),
      };
    });

  // ---------- P3: fuel history (last 14 days) ----------
  // Fictional station names (no real brands).
  const STATIONS: Record<string, [string, string, number, number][]> = {
    ruh: [
      ["محطة الطريق الدائري الشرقي", "Eastern Ring Rd station", 24.64, 46.79],
      ["محطة طريق الخرج", "Al-Kharj Rd station", 24.58, 46.86],
      ["محطة حي الملقا", "Al-Malqa station", 24.8, 46.62],
    ],
    jed: [
      ["محطة طريق الحرمين", "Haramain Rd station", 21.45, 39.23],
      ["محطة طريق الملك", "King Rd station", 21.6, 39.12],
    ],
    dmm: [
      ["محطة طريق الخليج", "Gulf Rd station", 26.35, 50.1],
      ["محطة الظهران", "Dhahran station", 26.29, 50.14],
    ],
  };
  const DIESEL_SAR = 1.79; // Saudi diesel price per litre (Jan 2026)
  const PETROL_SAR = 2.18; // approx. 91 petrol
  const DAILY_KM: Record<string, number> = {
    heavy_truck: 260,
    light_truck: 180,
    van: 150,
    pickup: 160,
  };
  const assignedDriver = new Map(
    assignments.map((a) => [a.vehicleId, a.driverId]),
  );
  const fuel: s.FuelTransaction[] = [];
  let f = 1;
  for (const v of vehicles) {
    const baseline = TYPE_BASELINE_L100[v.type] * (0.9 + rand() * 0.2);
    const diesel = v.type === "heavy_truck" || v.type === "light_truck";
    // Walk backwards from today's odometer.
    let odo = v.odometerKm;
    let hoursAgo = int(3, 20);
    const fills: s.FuelTransaction[] = [];
    while (hoursAgo < 14 * 24) {
      const gapDays = 1 + rand();
      const km = Math.round(DAILY_KM[v.type] * gapDays * (0.85 + rand() * 0.3));
      const liters = Math.round((km * baseline * (0.96 + rand() * 0.08)) / 100);
      const [nameAr, nameEn, lat, lng] = pick(STATIONS[v.branchId]);
      const jitter = () => (rand() - 0.5) * 0.0008; // the truck parks ~40 m from the pump
      fills.push({
        id: `f-${pad(f++, 4)}`,
        vehicleId: v.id,
        cardRef: null, // the seed predates card imports
        driverId: assignedDriver.get(v.id) ?? null,
        at: new Date(now.getTime() - hoursAgo * 3_600_000),
        liters: Math.min(liters, v.tankLiters - 5),
        amountSar: +(
          Math.min(liters, v.tankLiters - 5) *
          (diesel ? DIESEL_SAR : PETROL_SAR)
        ).toFixed(2),
        stationNameAr: nameAr,
        stationNameEn: nameEn,
        stationLat: lat,
        stationLng: lng,
        vehicleLat: lat + jitter(),
        vehicleLng: lng + jitter(),
        odometerKm: odo,
        source: "card",
        fuelType: diesel ? "diesel" : "gasoline_91",
        vatSar: +(
          (Math.min(liters, v.tankLiters - 5) *
            (diesel ? DIESEL_SAR : PETROL_SAR) *
            15) /
          115
        ).toFixed(2),
        hasReceipt: false,
      });
      odo -= km;
      hoursAgo += Math.round(gapDays * 24);
    }
    fuel.push(...fills.reverse());
  }

  // One suspicious fill-up in Jeddah, 5 hours ago: the card was used at a
  // station while the truck's tracker put it 14 km away. The rules engine
  // flags it on its first run → a real "fraud?" case for the fuel controller.
  const jedTruck = vehicles.find(
    (v) =>
      v.branchId === "jed" && v.status === "active" && assignedDriver.has(v.id),
  );
  if (jedTruck) {
    const last = fuel.filter((x) => x.vehicleId === jedTruck.id).at(-1)!;
    fuel.push({
      ...last,
      id: `f-${pad(f++, 4)}`,
      at: new Date(now.getTime() - 5 * 3_600_000),
      liters: Math.round(jedTruck.tankLiters * 0.55),
      amountSar: +(jedTruck.tankLiters * 0.55 * DIESEL_SAR).toFixed(2),
      vatSar: +((jedTruck.tankLiters * 0.55 * DIESEL_SAR * 15) / 115).toFixed(
        2,
      ),
      stationNameAr: "محطة طريق الملك",
      stationNameEn: "King Rd station",
      stationLat: 21.6,
      stationLng: 39.12,
      vehicleLat: 21.48,
      vehicleLng: 39.19,
      odometerKm: last.odometerKm + 90,
    });
  }

  // Two more for the Fuel panel's demo (docs/ux/fuel.md, Panel), both newer
  // than fuel_checked_until so the first engine run flags them: a fill bigger
  // than the tank the office already asked about (the driver answered), and
  // a second fill 50 min after the first (asked, no answer yet).
  const messages: s.Message[] = [];
  const arDriverVehicles = vehicles.filter(
    (v) =>
      v.status === "active" &&
      v.id !== jedTruck?.id &&
      drivers.find((d) => d.id === assignedDriver.get(v.id))?.language === "ar",
  );
  const lastFill = (v: s.Vehicle) =>
    fuel.filter((x) => x.vehicleId === v.id).at(-1)!;
  const ago = (h: number) => new Date(now.getTime() - h * 3_600_000);
  const overTankTruck = arDriverVehicles[0];
  if (overTankTruck) {
    const last = lastFill(overTankTruck);
    const liters = Math.round(overTankTruck.tankLiters * 1.2);
    const sar = liters * (last.fuelType === "diesel" ? DIESEL_SAR : PETROL_SAR);
    const tx = {
      ...last,
      id: `f-${pad(f++, 4)}`,
      at: ago(8),
      liters,
      amountSar: +sar.toFixed(2),
      vatSar: +((sar * 15) / 115).toFixed(2),
      odometerKm: last.odometerKm + 120,
    };
    fuel.push(tx);
    const q = fillQuestion(tx, [
      { kind: "over_tank", liters, tankLiters: overTankTruck.tankLiters },
    ])!;
    messages.push(
      {
        id: "msg-demo-1",
        driverId: tx.driverId!,
        fromDriver: false,
        fromUserId: "u-ops",
        templateKey: q.key,
        params: q.params,
        body: null,
        tripId: null,
        incidentId: null,
        requiresAck: false,
        acknowledgedAt: null,
        createdAt: ago(7),
      },
      {
        id: "msg-demo-2",
        driverId: tx.driverId!,
        fromDriver: true,
        fromUserId: null,
        templateKey: null,
        params: fillTag(tx),
        body: "عبّيت الخزان الرئيسي وجالون احتياط للمولّد في الموقع، الفاتورة معي.",
        tripId: null,
        incidentId: null,
        requiresAck: false,
        acknowledgedAt: null,
        createdAt: ago(6),
      },
    );
  }
  const repeatTruck = arDriverVehicles.find(
    (v) =>
      v !== overTankTruck &&
      lastFill(v).at < ago(2) &&
      lastFill(v).at > ago(11),
  );
  if (repeatTruck) {
    const last = lastFill(repeatTruck);
    const tx = {
      ...last,
      id: `f-${pad(f++, 4)}`,
      at: new Date(last.at.getTime() + 50 * 60_000),
      odometerKm: last.odometerKm + 4,
    };
    fuel.push(tx);
    const q = fillQuestion(tx, [
      {
        kind: "repeat_fill",
        minutes: 50,
        liters: Math.round(last.liters + tx.liters),
      },
    ])!;
    messages.push({
      id: "msg-demo-3",
      driverId: tx.driverId!,
      fromDriver: false,
      fromUserId: "u-ops",
      templateKey: q.key,
      params: q.params,
      body: null,
      tripId: null,
      incidentId: null,
      requiresAck: false,
      acknowledgedAt: new Date(tx.at.getTime() + 30 * 60_000),
      createdAt: new Date(tx.at.getTime() + 20 * 60_000),
    });
  }

  // ---------- P4: today's trips ----------
  const trips = buildDayPlan(
    vehicles.map((v) => ({
      id: v.id,
      branchId: v.branchId,
      capacityKg: v.capacityKg,
      driverId: assignedDriver.get(v.id) ?? null,
      runsTrips: v.status === "active",
    })),
    now,
  );

  // Today's plan is looked after by the branch's dispatcher (Users → hand-over).
  const tripOwner = dispatcherByBranch(USERS);
  const ownedTrips = trips.map((t) => ({
    ...t,
    ownerUserId:
      t.status === "delivered" ? null : (tripOwner[t.branchId] ?? null),
  }));

  // One open work order the maintenance lead looks after, so changing their
  // role or deactivating them asks for a hand-over in the demo.
  const acVehicle =
    vehicles.find((v) => v.branchId === "jed" && v.status === "active") ??
    vehicles[0];
  // (Numbered after the workshop orders above.)
  workOrders.push({
    id: "wo-open-1",
    number: 2001 + workOrders.length,
    vehicleId: acVehicle.id,
    workshopId: null,
    titleAr: "المكيف لا يبرد: فحص",
    titleEn: "AC not cooling: inspect",
    status: "open",
    createdAt: new Date(now.getTime() - 3 * 3_600_000),
    ownerUserId: "u-maint",
  });

  // The drop-off side of the cycle: vehicles with a driver and a booked
  // workshop day. A preventive service today (the driver home shows the
  // drop-off task) and a fault booked for yesterday that never arrived
  // (the engine raises wo_late for it).
  const bookable = (v: (typeof vehicles)[number]) =>
    v.status === "active" &&
    !workOrders.some((w) => w.vehicleId === v.id) &&
    assignments.some((a) => a.vehicleId === v.id && !a.endedAt);
  const withDriver = (id: string, branchId: string) =>
    vehicles.find((v) => v.id === id && bookable(v)) ?? vehicles.find((v) => v.branchId === branchId && bookable(v));
  const atDay = (days: number, hour: number) => new Date(riyadhDayStart(now).getTime() + days * 86_400_000 + hour * 3_600_000);
  const serviceVehicle = withDriver("v-020", "jed");
  if (serviceVehicle) {
    workOrders.push({
      id: "wo-book-1",
      number: 2001 + workOrders.length,
      vehicleId: serviceVehicle.id,
      workshopId: "ws-jed-1",
      titleAr: "صيانة دورية: تغيير الزيت",
      titleEn: "Service: oil change",
      status: "assigned",
      kind: "preventive",
      serviceKeys: ["oil"],
      createdAt: new Date(now.getTime() - 2 * 86_400_000),
      scheduledAt: atDay(0, 9),
      ownerUserId: "u-maint",
    });
  }
  const lateVehicle = withDriver("v-033", "dmm");
  if (lateVehicle) {
    workOrders.push({
      id: "wo-book-2",
      number: 2001 + workOrders.length,
      vehicleId: lateVehicle.id,
      workshopId: "ws-dmm-1",
      titleAr: "الفرامل: صوت عند التوقف",
      titleEn: "Brakes: noise when stopping",
      status: "assigned",
      kind: "fault",
      system: "brakes",
      createdAt: new Date(now.getTime() - 3 * 86_400_000),
      scheduledAt: atDay(-1, 8),
      ownerUserId: "u-maint",
    });
  }

  // Users → Invites: one waiting for the person to accept, one whose link
  // ran out (it can be sent again). The tokens are random: the demo can't
  // accept them (no token hashes to these), but Resend issues a working link (printed to the server log).
  const DAY_MS = 86_400_000;
  const invites: s.Invite[] = [
    {
      id: "inv-demo-1",
      email: "majed@masar.demo",
      name: "Majed Al-Harbi",
      role: "dispatcher",
      branchId: "jed",
      tokenHash: "seed-invite-1",
      invitedByUserId: "u-admin",
      sentAt: new Date(now.getTime() - DAY_MS),
      expiresAt: new Date(now.getTime() + 6 * DAY_MS),
      acceptedAt: null,
      userId: null,
    },
    {
      id: "inv-demo-2",
      email: "faisal@masar.demo",
      name: "Faisal Al-Qahtani",
      role: "maintenance",
      branchId: "dmm",
      tokenHash: "seed-invite-2",
      invitedByUserId: "u-admin",
      sentAt: new Date(now.getTime() - 10 * DAY_MS),
      expiresAt: new Date(now.getTime() - 3 * DAY_MS),
      acceptedAt: null,
      userId: null,
    },
  ];

  // ---------- P3: last week's resolved incidents (history for MTTR) ----------
  const past: [s.AlertType, s.Severity, s.Role, number, number][] = [
    // type, severity, owner, days ago, minutes to resolve
    // Severity and team follow the rules table (domain/incident/routing.ts).
    ["driver_issue", "medium", "maintenance", 6, 40],
    ["tracker_offline", "low", "ops_manager", 5, 140],
    ["fault_code", "medium", "maintenance", 4, 310],
    ["fuel_anomaly", "low", "ops_manager", 4, 95],
    ["fault_code", "high", "maintenance", 3, 120],
    ["driver_issue", "medium", "dispatcher", 2, 180],
    ["tracker_offline", "high", "ops_manager", 2, 65],
    ["tracker_offline", "low", "ops_manager", 1, 30],
  ];
  const activeVehicles = vehicles.filter((v) => v.status === "active");
  const incidents: (typeof s.incidents.$inferInsert)[] = [];
  const incidentEvents: (typeof s.incidentEvents.$inferInsert)[] = [];
  const owners: Record<string, string> = {
    dispatcher: "u-dispatch",
    ops_manager: "u-ops",
    maintenance: "u-maint",
  };
  past.forEach(([type, severity, role, daysAgo, mttr], i) => {
    const id = `inc-h${i + 1}`;
    const openedAt = new Date(
      now.getTime() - daysAgo * 86_400_000 - int(1, 8) * 3_600_000,
    );
    const ackAt = new Date(openedAt.getTime() + int(2, 12) * 60_000);
    const resolvedAt = new Date(openedAt.getTime() + mttr * 60_000);
    incidents.push({
      id,
      number: 1001 + i,
      vehicleId: activeVehicles[(i * 7) % activeVehicles.length].id,
      primaryType: type,
      severity,
      status: "closed",
      ownerRole: role,
      assigneeUserId: owners[role],
      openedAt,
      assignedAt: ackAt,
      closedAt: resolvedAt,
      ...HISTORY_OUTCOME[type],
      slaMinutes: { critical: 5, high: 15, medium: 30, low: 60 }[severity],
      scripted: false,
    });
    incidentEvents.push(
      {
        id: `${id}-e1`,
        incidentId: id,
        at: openedAt,
        kind: "opened",
        data: { type },
      },
      {
        id: `${id}-e2`,
        incidentId: id,
        at: ackAt,
        kind: "assigned",
        actorUserId: owners[role],
        data: { to: owners[role], self: true },
      },
      {
        id: `${id}-e3`,
        incidentId: id,
        at: resolvedAt,
        kind: "closed",
        actorUserId: owners[role],
        data: closedEventData(type),
      },
    );
  });

  // ---------- Escalation demo (docs/ux/incidents.md, Flow 3) ----------
  // A critical engine code nobody in Maintenance took: opened 20 min ago
  // with a 15-min limit (High runs 24/7). The engine's first tick moves it
  // up to the Ops Managers; ten minutes later it reaches the Admin, who is
  // then reminded every time limit until someone takes it.
  const agedVehicle =
    activeVehicles.find(
      (v) => v.branchId === "ruh" && v.type === "heavy_truck",
    ) ?? activeVehicles[0];
  const agedAt = new Date(now.getTime() - 20 * 60_000);
  incidents.push({
    id: "inc-aged",
    number: 1001 + past.length,
    vehicleId: agedVehicle.id,
    primaryType: "fault_code",
    severity: "high",
    status: "open",
    ownerRole: "maintenance",
    openedAt: agedAt,
    slaMinutes: 15,
    escalationLevel: 0,
    scripted: false,
  });
  const alerts: (typeof s.alerts.$inferInsert)[] = [
    {
      id: "al-aged",
      type: "fault_code",
      severity: "high",
      vehicleId: agedVehicle.id,
      data: {
        code: "P0217",
        descriptionEn: "Engine overheating",
        descriptionAr: "ارتفاع حرارة المحرك",
      },
      firedAt: agedAt,
      incidentId: "inc-aged",
    },
  ];
  incidentEvents.push(
    {
      id: "inc-aged-e1",
      incidentId: "inc-aged",
      at: agedAt,
      kind: "opened",
      data: { type: "fault_code", team: "maintenance", alsoNotify: [] },
    },
    {
      id: "inc-aged-e2",
      incidentId: "inc-aged",
      at: agedAt,
      kind: "alert_attached",
      data: { alertId: "al-aged", type: "fault_code", code: "P0217" },
    },
  );

  // The rules engine only looks at fuel fill-ups newer than this, so the
  // 14 days of normal history aren't re-checked on the first run.
  const systemState: (typeof s.systemState.$inferInsert)[] = [
    {
      key: "fuel_checked_until",
      value: new Date(now.getTime() - 12 * 3_600_000).toISOString(),
    },
    { key: "trips_day", value: trips[0]?.id.slice(2, 12) ?? "" },
  ];

  return {
    branches: BRANCHES,
    users: USERS.map((u) => ({
      ...u,
      lastSeenAt:
        SEEN_MIN_AGO[u.id] === undefined
          ? null
          : new Date(now.getTime() - SEEN_MIN_AGO[u.id] * 60_000),
    })),
    vehicles,
    drivers,
    driverAssignments: assignments,
    documents: docs,
    workshops,
    fuelTransactions: fuel,
    trips: ownedTrips.map((t, i) => ({ ...t, number: 5001 + i })),
    shipmentEvents: queueEvents(ownedTrips, now),
    workOrders,
    invites,
    incidents,
    alerts,
    incidentEvents,
    messages,
    systemState,
  };
}

// Insert order respects foreign keys.
export const SEED_ORDER = [
  "branches",
  "users",
  "vehicles",
  "drivers",
  "driverAssignments",
  "documents",
  "workshops",
  "workOrders",
  "fuelTransactions",
  "trips",
  "shipmentEvents",
  "invites",
  "incidents",
  "alerts",
  "incidentEvents",
  "messages",
  "systemState",
] as const;

// Counters continue from the seeded numbers: next incident INC-1010,
// next work order after the ones open today (WO-2001…), next trip after the seeded ones.
export const SEQUENCE_SQL = [
  `select setval(pg_get_serial_sequence('incidents','number'), coalesce((select max(number) from incidents), 1000))`,
  `select setval(pg_get_serial_sequence('work_orders','number'), greatest(2000, coalesce((select max(number) from work_orders), 2000)))`,
  `select setval(pg_get_serial_sequence('trips','number'), coalesce((select max(number) from trips), 5000))`,
];
