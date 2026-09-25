// Builds the demo company from scratch: `npm run db:reset`.
// Deterministic (seeded random), so every reset produces the same fleet,
// and screenshots in the case study stay reproducible.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { mkdirSync, rmSync } from "node:fs";
import * as s from "./schema";
import { blocksVehicle, expiryStatus } from "../domain/compliance/expiry";

const DB_PATH = process.env.PGLITE_PATH ?? "./.data/pglite";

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

const today = new Date();
const daysFromNow = (d: number) =>
  new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);

// ---------- reference data ----------

const BRANCHES: s.Branch[] = [
  { id: "ruh", nameAr: "الرياض", nameEn: "Riyadh", lat: 24.7136, lng: 46.6753 },
  { id: "jed", nameAr: "جدة", nameEn: "Jeddah", lat: 21.4858, lng: 39.1925 },
  { id: "dmm", nameAr: "الدمام", nameEn: "Dammam", lat: 26.4207, lng: 50.0888 },
];
// How many vehicles each branch runs (40 total).
const BRANCH_SIZE: Record<string, number> = { ruh: 18, jed: 13, dmm: 9 };

const MODELS = [
  { type: "heavy_truck", make: "Mercedes-Benz", model: "Actros 1845", tank: 400, cap: 18000, weight: 3 },
  { type: "heavy_truck", make: "Volvo", model: "FH 460", tank: 450, cap: 20000, weight: 2 },
  { type: "light_truck", make: "Isuzu", model: "NPR", tank: 100, cap: 4000, weight: 5 },
  { type: "light_truck", make: "Hino", model: "300", tank: 100, cap: 4500, weight: 4 },
  { type: "light_truck", make: "Mitsubishi Fuso", model: "Canter", tank: 100, cap: 4000, weight: 2 },
  { type: "van", make: "Hyundai", model: "H100", tank: 65, cap: 1000, weight: 4 },
  { type: "van", make: "Toyota", model: "Hiace", tank: 70, cap: 1200, weight: 3 },
  { type: "pickup", make: "Toyota", model: "Hilux", tank: 80, cap: 900, weight: 4 },
  { type: "pickup", make: "Nissan", model: "Navara", tank: 80, cap: 900, weight: 2 },
] as const;
const WEIGHTED_MODELS = MODELS.flatMap((m) => Array(m.weight).fill(m));

// Letters allowed on Saudi plates.
const PLATE_LETTERS = ["ا", "ب", "ح", "د", "ر", "س", "ص", "ط", "ع", "ق", "ك", "ل", "م", "ن", "هـ", "و", "ى"];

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
const USERS: s.User[] = [
  { id: "u-admin", nameAr: "ريم السبيعي", nameEn: "Reem Al-Subaie", role: "admin", branchId: null },
  { id: "u-ops", nameAr: "عمر الراشد", nameEn: "Omar Al-Rashed", role: "ops_manager", branchId: null },
  { id: "u-dispatch", nameAr: "سارة المالكي", nameEn: "Sara Al-Malki", role: "dispatcher", branchId: "ruh" },
  { id: "u-maint", nameAr: "حسن البلوي", nameEn: "Hassan Al-Balawi", role: "maintenance", branchId: "ruh" },
  { id: "u-fuel", nameAr: "نورة الشهراني", nameEn: "Noura Al-Shahrani", role: "fuel_controller", branchId: null },
  { id: "u-owner", nameAr: "فيصل الحمدان", nameEn: "Faisal Al-Hamdan", role: "owner", branchId: null },
];

// Expiry: mostly comfortable, a few expiring soon, a couple already expired,
// so the compliance screens have something real to show.
function expiryOffset(): number {
  const r = rand();
  if (r < 0.02) return -int(1, 40); // expired
  if (r < 0.12) return int(0, 30); // expiring
  return int(31, 700);
}

// ---------- build ----------

async function main() {
  rmSync(DB_PATH, { recursive: true, force: true });
  mkdirSync(DB_PATH, { recursive: true });
  const client = new PGlite(DB_PATH);
  const db = drizzle(client, { schema: s });
  await migrate(db, { migrationsFolder: "./src/db/migrations" });

  await db.insert(s.branches).values(BRANCHES);
  await db.insert(s.users).values(USERS);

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
        plateLetters: [pick(PLATE_LETTERS), pick(PLATE_LETTERS), pick(PLATE_LETTERS)].join(" "),
        plateNumber: String(int(1000, 9999)),
        vin: `${m.make.slice(0, 3).toUpperCase()}${year}${pad(int(0, 99999999), 8)}`.padEnd(17, "X"),
        sequenceNumber: String(int(100000000, 999999999)),
        make: m.make,
        model: m.model,
        year,
        type: m.type,
        capacityKg: m.cap,
        tankLiters: m.tank,
        odometerKm: (2026 - year) * int(40000, 90000) + int(0, 20000),
        status: "active",
      });
    }
  }

  // Vehicle documents
  const docs: s.Document[] = [];
  let d = 1;
  for (const v of vehicles) {
    for (const type of ["istimara", "insurance", "fahas", "operating_card"] as const) {
      docs.push({
        id: `d-${pad(d++, 4)}`,
        type,
        vehicleId: v.id,
        driverId: null,
        number: String(int(10000000, 99999999)),
        expiresAt: daysFromNow(expiryOffset()),
      });
    }
  }

  // Availability: an expired critical document blocks the vehicle (D6).
  for (const v of vehicles) {
    const blocked = docs.some(
      (doc) => doc.vehicleId === v.id && blocksVehicle(doc.type, expiryStatus(doc.expiresAt, today))
    );
    if (blocked) v.status = "blocked";
  }
  // A few in the workshop and one written off, for realism.
  const activeOnes = vehicles.filter((v) => v.status === "active");
  for (const v of activeOnes.slice(3, 6)) v.status = "in_maintenance";
  activeOnes[10].status = "out_of_service";

  await db.insert(s.vehicles).values(vehicles);

  // Drivers, spread across branches in proportion to their fleet size.
  const branchCycle = BRANCHES.flatMap((b) => Array(BRANCH_SIZE[b.id]).fill(b.id));
  const drivers: s.Driver[] = DRIVERS.map(([nameAr, nameEn, nationality, language], i) => ({
    id: `dr-${pad(i + 1, 3)}`,
    branchId: branchCycle[Math.floor((i / DRIVERS.length) * branchCycle.length)],
    nameAr,
    nameEn,
    phone: `+9665${int(0, 9)}${pad(int(0, 9999999), 7)}`,
    nationality,
    language,
    status: rand() < 0.08 ? "on_leave" : rand() < 0.75 ? "on_duty" : "off_duty",
    score: int(58, 98),
  }));
  await db.insert(s.drivers).values(drivers);

  for (const dr of drivers) {
    // Saudi citizens don't have an Iqama (residency permit).
    const types: s.DocumentType[] = ["license", "driver_card", ...(dr.nationality === "SA" ? [] : ["iqama" as const])];
    for (const type of types) {
      docs.push({
        id: `d-${pad(d++, 4)}`,
        type,
        vehicleId: null,
        driverId: dr.id,
        number: String(int(1000000000, 2999999999)),
        expiresAt: daysFromNow(expiryOffset()),
      });
    }
  }
  await db.insert(s.documents).values(docs);

  // Assignments: each available driver gets one vehicle in their branch.
  // Vehicles left over are spares, which is normal in a real fleet.
  const assignments: (typeof s.driverAssignments.$inferInsert)[] = [];
  const free = new Set(vehicles.filter((v) => v.status !== "out_of_service").map((v) => v.id));
  let a = 1;
  for (const dr of drivers.filter((x) => x.status !== "on_leave")) {
    const v = vehicles.find((x) => x.branchId === dr.branchId && free.has(x.id));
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
  await db.insert(s.driverAssignments).values(assignments);

  const count = (st: string) => vehicles.filter((v) => v.status === st).length;
  console.log(
    `Seeded ${BRANCHES.length} branches, ${vehicles.length} vehicles ` +
      `(${count("blocked")} blocked, ${count("in_maintenance")} in maintenance), ` +
      `${drivers.length} drivers, ${assignments.length} assignments, ${docs.length} documents.`
  );
  await client.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
