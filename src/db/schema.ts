// Database tables for P1 (see ERD D8 in Diagrams.md).
// Later phases add telemetry, trips, fuel, work orders, incidents.
import {
  date,
  integer,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

// ---------- Enums ----------

export const roleEnum = pgEnum("role", [
  "admin",
  "ops_manager",
  "dispatcher",
  "maintenance",
  "fuel_controller",
  "owner",
]);

export const vehicleTypeEnum = pgEnum("vehicle_type", [
  "heavy_truck",
  "light_truck",
  "van",
  "pickup",
]);

// Availability status, a business decision (D6). Live movement status
// (moving/idle/offline) comes from telemetry in P2 and is kept separate.
export const vehicleStatusEnum = pgEnum("vehicle_status", [
  "active",
  "in_maintenance",
  "blocked",
  "out_of_service",
  "retired",
]);

export const driverStatusEnum = pgEnum("driver_status", [
  "on_duty",
  "off_duty",
  "on_leave",
]);

// Driver app languages (the office app only uses ar/en).
export const languageEnum = pgEnum("language", ["ar", "en", "ur", "hi", "bn"]);

export const documentTypeEnum = pgEnum("document_type", [
  // vehicle
  "istimara",
  "insurance",
  "fahas",
  "operating_card",
  // driver
  "license",
  "iqama",
  "driver_card",
]);

// ---------- Tables ----------

export const branches = pgTable("branches", {
  id: text("id").primaryKey(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  role: roleEnum("role").notNull(),
  // null = sees all branches
  branchId: text("branch_id").references(() => branches.id),
});

export const vehicles = pgTable("vehicles", {
  id: text("id").primaryKey(),
  branchId: text("branch_id")
    .notNull()
    .references(() => branches.id),
  // Saudi plate: 3 Arabic letters + up to 4 digits, e.g. "ا ب ح" + "1234"
  plateLetters: text("plate_letters").notNull(),
  plateNumber: text("plate_number").notNull(),
  vin: text("vin").notNull(),
  sequenceNumber: text("sequence_number").notNull(),
  make: text("make").notNull(),
  model: text("model").notNull(),
  year: integer("year").notNull(),
  type: vehicleTypeEnum("type").notNull(),
  capacityKg: integer("capacity_kg").notNull(),
  tankLiters: integer("tank_liters").notNull(),
  odometerKm: integer("odometer_km").notNull(),
  status: vehicleStatusEnum("status").notNull().default("active"),
});

export const drivers = pgTable("drivers", {
  id: text("id").primaryKey(),
  branchId: text("branch_id")
    .notNull()
    .references(() => branches.id),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  phone: text("phone").notNull(),
  nationality: text("nationality").notNull(), // ISO code: SA, PK, IN, BD, EG...
  language: languageEnum("language").notNull(),
  status: driverStatusEnum("status").notNull().default("off_duty"),
  score: integer("score").notNull(), // 0–100 driving behaviour score
});

export const driverAssignments = pgTable("driver_assignments", {
  id: text("id").primaryKey(),
  vehicleId: text("vehicle_id")
    .notNull()
    .references(() => vehicles.id),
  driverId: text("driver_id")
    .notNull()
    .references(() => drivers.id),
  startedAt: timestamp("started_at").notNull(),
  endedAt: timestamp("ended_at"), // null = current assignment
});

// One table for vehicle and driver documents; exactly one owner is set.
export const documents = pgTable("documents", {
  id: text("id").primaryKey(),
  type: documentTypeEnum("type").notNull(),
  vehicleId: text("vehicle_id").references(() => vehicles.id),
  driverId: text("driver_id").references(() => drivers.id),
  number: text("number").notNull(),
  expiresAt: date("expires_at", { mode: "date" }).notNull(),
});

export type Branch = typeof branches.$inferSelect;
export type User = typeof users.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Driver = typeof drivers.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type Role = (typeof roleEnum.enumValues)[number];
export type VehicleStatus = (typeof vehicleStatusEnum.enumValues)[number];
export type DocumentType = (typeof documentTypeEnum.enumValues)[number];
