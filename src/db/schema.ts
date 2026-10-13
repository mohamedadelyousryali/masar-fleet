// Database tables (see ERD D8 in Diagrams.md).
// Every table has row-level security ON with no policies: the public
// Supabase API can't read or write anything. Only the app's server, which
// connects as the database owner, can.
import {
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ---------- Enums ----------

// One person, one role (docs/ux/sign-in-and-roles.md): Admin > Ops Manager >
// Dispatcher, Maintenance, Finance. What each role may open or change is in
// lib/auth/permissions.ts. Drivers aren't office users: they have their own app.
export const roleEnum = pgEnum("role", [
  "admin",
  "ops_manager",
  "dispatcher",
  "maintenance",
  "finance",
]);

// What went into the tank. Card exports name the product; the vehicle has the one it takes.
export const fuelTypeEnum = pgEnum("fuel_type", ["diesel", "gasoline_91", "gasoline_95"]);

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
  // A key from domain/settings/cities.ts (the label is translated there).
  city: text("city").notNull().default("riyadh"),
  // The depot: where the branch's trucks start and end the day.
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
}).enableRLS();

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  role: roleEnum("role").notNull(),
  // null = sees all branches
  branchId: text("branch_id").references(() => branches.id),
  // Sign-in: email + a scrypt hash of the password (src/lib/auth/secret.ts).
  // Never the password itself.
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  // A deactivated account can't sign in, and an open session stops working.
  active: boolean("active").notNull().default(true),
  // 5 wrong passwords in a row → locked for 15 minutes (server/auth-actions.ts).
  failedSignIns: integer("failed_sign_ins").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  // Settings → Account (everyone edits their own).
  phone: text("phone"),
  notifyPush: boolean("notify_push").notNull().default(true),
  notifyInApp: boolean("notify_in_app").notNull().default(true),
  // Users → "Latest activity": set on sign-in and, at most every few
  // minutes, on any office request (lib/session.ts).
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
}).enableRLS();

// Users → Invite: an office user who hasn't set a password yet. The emailed
// link (only its hash is stored) is valid 7 days; accepting it creates the
// user. An expired invite can be sent again, which issues a new link.
export const invites = pgTable("invites", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  role: roleEnum("role").notNull(),
  branchId: text("branch_id").references(() => branches.id), // null = all branches
  tokenHash: text("token_hash").notNull().unique(),
  invitedByUserId: text("invited_by_user_id").references(() => users.id),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  userId: text("user_id").references(() => users.id), // set when accepted
}, (t) => [index("invites_email_idx").on(t.email)]).enableRLS();

// Who changed what, for changes that aren't on an incident timeline:
// invites, role changes, deactivations, hand-overs, alert rules, branches.
export const auditLog = pgTable("audit_log", {
  id: text("id").primaryKey(),
  at: timestamp("at", { withTimezone: true }).notNull(),
  actorUserId: text("actor_user_id").references(() => users.id),
  // e.g. user.invited, user.role_changed, user.deactivated, work.handed_over,
  // alert_rules.saved, branch.added, branch.deleted
  action: text("action").notNull(),
  targetId: text("target_id"),
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
}, (t) => [index("audit_log_target_idx").on(t.targetId)]).enableRLS();

// "Forgot password": a one-time link. Only a hash of the token is stored, so
// a database leak doesn't hand out working links.
export const passwordResets = pgTable("password_resets", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
}, (t) => [index("password_resets_user_idx").on(t.userId)]).enableRLS();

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
  fuelType: fuelTypeEnum("fuel_type").notNull().default("diesel"),
  odometerKm: integer("odometer_km").notNull(),
  status: vehicleStatusEnum("status").notNull().default("active"),
}).enableRLS();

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
  // Driver sign-in: phone number + a 4-digit PIN, stored as a scrypt hash.
  // 5 wrong PINs in a row lock the app until the driver sets a new PIN with
  // a code sent by SMS ("Forgot PIN").
  pinHash: text("pin_hash"),
  pinFailedTries: integer("pin_failed_tries").notNull().default(0),
  pinLocked: boolean("pin_locked").notNull().default(false),
}).enableRLS();

// "Forgot PIN": a 6-digit code sent by SMS to the driver's registered phone.
// Only a hash is stored; it expires, works once, and allows a few tries.
export const driverPinResets = pgTable("driver_pin_resets", {
  id: text("id").primaryKey(),
  driverId: text("driver_id")
    .notNull()
    .references(() => drivers.id),
  codeHash: text("code_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  tries: integer("tries").notNull().default(0),
}, (t) => [index("driver_pin_resets_driver_idx").on(t.driverId)]).enableRLS();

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
}).enableRLS();

// One table for vehicle and driver documents; exactly one owner is set.
export const documents = pgTable("documents", {
  id: text("id").primaryKey(),
  type: documentTypeEnum("type").notNull(),
  vehicleId: text("vehicle_id").references(() => vehicles.id),
  driverId: text("driver_id").references(() => drivers.id),
  number: text("number").notNull(),
  expiresAt: date("expires_at", { mode: "date" }).notNull(),
  // P5 renewal workflow: expiring → renewal started → renewed (Features.md §8).
  renewalStartedAt: timestamp("renewal_started_at", { withTimezone: true }),
  renewedAt: timestamp("renewed_at", { withTimezone: true }),
  previousExpiresAt: date("previous_expires_at", { mode: "date" }),
}, (t) => [index("documents_vehicle_idx").on(t.vehicleId), index("documents_driver_idx").on(t.driverId)]).enableRLS();

// =====================================================================
// P3: alerts → incidents, fuel, maintenance
// =====================================================================

export const severityEnum = pgEnum("severity", ["critical", "high", "medium", "low"]);

// What can fire an alert (docs/ux/incidents.md, "Rules"). Each type has a
// default team (domain/incident/routing.ts). "Idle too long" is gone from the
// product, and expired documents are handled in Compliance, not as incidents.
export const alertTypeEnum = pgEnum("alert_type", [
  "fuel_anomaly",
  "fault_code",
  // Tracker / WASL silent: one rule. A silent tracker is also why WASL gets
  // no data, so both types land in the same incident (grouping.ts).
  "tracker_offline",
  "wasl_not_transmitting",
  "driver_issue",
  // SOS pressed in the driver app, or a hard impact with no "I'm OK" in 60 s.
  "sos",
  "hard_impact",
]);

// Incident lifecycle (docs/ux/incidents.md): open (no one on it yet) →
// assigned (one named person) → closed (with an outcome, see closeKindEnum).
// Escalation doesn't change the status; it's tracked in escalationLevel.
export const incidentStatusEnum = pgEnum("incident_status", ["open", "assigned", "closed"]);

// How an incident was closed: nothing was needed (with a reason), a quick
// fix (with a note), handed off to the module that owns the work (work order,
// fuel check, trip cover), or the problem cleared itself (system note).
export const closeKindEnum = pgEnum("close_kind", ["no_action", "quick_fix", "hand_off", "auto_cleared"]);
export const closeReasonEnum = pgEnum("close_reason", ["data_error", "already_fixed", "duplicate", "pressed_by_mistake"]);

export const alerts = pgTable("alerts", {
  id: text("id").primaryKey(),
  type: alertTypeEnum("type").notNull(),
  severity: severityEnum("severity").notNull(),
  vehicleId: text("vehicle_id").notNull().references(() => vehicles.id),
  // Facts behind the alert, e.g. { liters: 180, baselineL100: 32, actualL100: 45 }
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
  firedAt: timestamp("fired_at", { withTimezone: true }).notNull(),
  incidentId: text("incident_id"),
  // The vehicle was in the workshop: the alert went on its open work order
  // instead of opening an incident (domain/incident/grouping.ts).
  workOrderId: text("work_order_id"),
}, (t) => [index("alerts_vehicle_idx").on(t.vehicleId)]).enableRLS();

export const incidents = pgTable("incidents", {
  id: text("id").primaryKey(),
  number: serial("number").notNull(), // shown as INC-1001
  vehicleId: text("vehicle_id").notNull().references(() => vehicles.id),
  primaryType: alertTypeEnum("primary_type").notNull(),
  severity: severityEnum("severity").notNull(),
  status: incidentStatusEnum("status").notNull().default("open"),
  // The team the incident is routed to (its queue).
  ownerRole: roleEnum("owner_role").notNull(),
  // The one named person working on it. Set by "Assign to me", by someone
  // assigning it, or automatically when the team has one person.
  assigneeUserId: text("assignee_user_id").references(() => users.id),
  // The time limit restarts from here. Reports always count the incident's
  // age from openedAt (the first alert), so reassigning never hides a delay.
  assignedAt: timestamp("assigned_at", { withTimezone: true }),
  openedAt: timestamp("opened_at", { withTimezone: true }).notNull(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  closeKind: closeKindEnum("close_kind"),
  closeReason: closeReasonEnum("close_reason"), // required when closeKind = no_action
  closeNote: text("close_note"), // required for a quick fix; the system note for auto_cleared
  slaMinutes: integer("sla_minutes").notNull(),
  // When the assignee first acted on the current assignment. Until then the
  // time limit keeps running (domain/incident/escalation.ts); taking it
  // yourself counts as acting.
  actedAt: timestamp("acted_at", { withTimezone: true }),
  // Steps climbed on the escalation ladder: 0 = with its team / assignee,
  // 1 = Ops Manager notified, 2 = Admin notified (and reminded every limit).
  escalationLevel: integer("escalation_level").notNull().default(0),
  // When the current escalation step (or the last Admin reminder) started:
  // the next time limit counts from here. Null = still on the first step.
  escalatedAt: timestamp("escalated_at", { withTimezone: true }),
  // Part of the scripted hero scenario (demo controls) vs. fired by the rules engine.
  scripted: boolean("scripted").notNull().default(false),
}, (t) => [index("incidents_vehicle_idx").on(t.vehicleId)]).enableRLS();

// Everything that happened to an incident, in order: the incident page's timeline.
export const incidentEvents = pgTable("incident_events", {
  id: text("id").primaryKey(),
  incidentId: text("incident_id").notNull().references(() => incidents.id),
  at: timestamp("at", { withTimezone: true }).notNull(),
  // opened | alert_attached | assigned | escalated | escalation_reminder |
  // closed | action | note
  // (older rows may also hold "acknowledged" and "status")
  kind: text("kind").notNull(),
  actorUserId: text("actor_user_id"),
  actorDriverId: text("actor_driver_id"),
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
}, (t) => [index("incident_events_incident_idx").on(t.incidentId)]).enableRLS();

// The bell: one row per person told about an incident. Before anyone is
// assigned the whole team hears about it (in-app); after that only the
// assignee does, as a push. Critical incidents push to everyone relevant.
// kind: new_incident | assigned | critical
export const notifications = pgTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  incidentId: text("incident_id").references(() => incidents.id),
  // A maintenance notification (wo_arrived, wo_late, …) points at its work
  // order instead of an incident (server/notifications.ts notifyWorkOrder).
  workOrderId: text("work_order_id"),
  // A document due soon (doc_due_30, doc_due_7) points at the document.
  documentId: text("document_id"),
  // new_incident, assigned, critical, escalated, escalation_reminder, sos
  // (domain/incident/audience.ts NotificationKind), and the wo_* kinds.
  kind: text("kind").notNull(),
  // Also sent to the phone (integrations/push.ts), not only in-app.
  push: boolean("push").notNull().default(false),
  // Extra facts for the bell, e.g. { by } = who assigned it.
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
}, (t) => [index("notifications_user_idx").on(t.userId)]).enableRLS();

// Flow 5 (docs/ux/incidents.md): SOS pressed, or a hard impact from the
// tracker, opens "Are you OK?" on the driver's phone for 60 seconds. Every
// check is kept, also "I'm OK" (a false alarm: logged, no alert). Any other
// answer, or none, raises a critical incident.
export const safetyAnswerEnum = pgEnum("safety_answer", ["ok", "help", "hurt", "no_answer"]);
// How the answer reached the office: the app, or an SMS when the phone had no internet.
export const safetyChannelEnum = pgEnum("safety_channel", ["app", "sms"]);

export const safetyChecks = pgTable("safety_checks", {
  id: text("id").primaryKey(),
  driverId: text("driver_id").notNull().references(() => drivers.id),
  vehicleId: text("vehicle_id").notNull().references(() => vehicles.id),
  // "sos" (the driver pressed SOS or chose Accident) or "hard_impact" (the tracker).
  trigger: alertTypeEnum("trigger").notNull(),
  channel: safetyChannelEnum("channel").notNull().default("app"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  answer: safetyAnswerEnum("answer"), // null = still asking
  answeredAt: timestamp("answered_at", { withTimezone: true }),
  incidentId: text("incident_id"),
  // Where the tracker put the vehicle when the check started.
  lat: real("lat"),
  lng: real("lng"),
  // The driver closed the screen on the phone.
  closedAt: timestamp("closed_at", { withTimezone: true }),
}, (t) => [index("safety_checks_driver_idx").on(t.driverId)]).enableRLS();

export const fuelSourceEnum = pgEnum("fuel_source", ["card", "driver_log"]);
export const fuelVerdictEnum = pgEnum("fuel_verdict", ["fraud", "mechanical", "behavior", "data_error", "ok"]);

export const fuelTransactions = pgTable("fuel_transactions", {
  id: text("id").primaryKey(),
  vehicleId: text("vehicle_id").notNull().references(() => vehicles.id),
  driverId: text("driver_id").references(() => drivers.id),
  at: timestamp("at", { withTimezone: true }).notNull(),
  liters: real("liters").notNull(),
  amountSar: real("amount_sar").notNull(),
  stationNameAr: text("station_name_ar").notNull(),
  stationNameEn: text("station_name_en").notNull(),
  stationLat: real("station_lat").notNull(),
  stationLng: real("station_lng").notNull(),
  // Where the tracker says the vehicle was at that moment (a ping within
  // GPS_WINDOW_MIN of the fill): the key evidence for "was it really there?"
  // (D11). Empty when the tracker was silent: the location can't be checked.
  vehicleLat: real("vehicle_lat"),
  vehicleLng: real("vehicle_lng"),
  odometerKm: integer("odometer_km").notNull(),
  source: fuelSourceEnum("source").notNull(),
  // The card company's transaction id: an import never adds the same one twice.
  cardRef: text("card_ref"),
  fuelType: fuelTypeEnum("fuel_type"),
  // VAT inside amountSar (15% in KSA), when the export or receipt shows it.
  vatSar: real("vat_sar"),
  // A driver-logged fill came with a photo of the receipt.
  hasReceipt: boolean("has_receipt").notNull().default(false),
}, (t) => [index("fuel_transactions_vehicle_idx").on(t.vehicleId), uniqueIndex("fuel_transactions_card_ref_idx").on(t.cardRef)]).enableRLS();

export const fuelInvestigations = pgTable("fuel_investigations", {
  id: text("id").primaryKey(),
  incidentId: text("incident_id").notNull().references(() => incidents.id),
  vehicleId: text("vehicle_id").notNull().references(() => vehicles.id),
  transactionId: text("transaction_id").references(() => fuelTransactions.id),
  verdict: fuelVerdictEnum("verdict"),
  note: text("note"),
  decidedByUserId: text("decided_by_user_id").references(() => users.id),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  // The driver of the fill-up: fraud verdicts are counted on them.
  driverId: text("driver_id").references(() => drivers.id),
  // "Ask the driver": when the message went out, and their answer as the
  // Ops Manager recorded it. Fraud needs an answer first.
  askedAt: timestamp("asked_at", { withTimezone: true }),
  driverAnswer: text("driver_answer"),
  // The first verdict starts the 30-day window for revising it.
  firstDecidedAt: timestamp("first_decided_at", { withTimezone: true }),
  // Mechanical: the work order it prepared, once confirmed.
  workOrderId: text("work_order_id"),
}, (t) => [index("fuel_investigations_incident_idx").on(t.incidentId), index("fuel_investigations_driver_idx").on(t.driverId)]).enableRLS();

export const workshops = pgTable("workshops", {
  id: text("id").primaryKey(),
  branchId: text("branch_id").notNull().references(() => branches.id),
  nameAr: text("name_ar").notNull(),
  nameEn: text("name_en").notNull(),
  internal: boolean("internal").notNull(),
  // Sent to the driver with the drop-off / pickup task.
  phone: text("phone"),
  whatsapp: text("whatsapp"),
  address: text("address"),
  lat: real("lat"),
  lng: real("lng"),
  // Makes it services (e.g. Toyota, Isuzu); a dealer is suggested first for
  // vehicles of those makes still under warranty.
  brands: text("brands").array(),
  dealer: boolean("dealer").notNull().default(false),
}).enableRLS();

// What a driver can report in the app. Vehicle faults (tire, engine, brakes,
// fuel system) go to Maintenance, delivery to the Dispatcher, police and
// medical to the Ops Manager (domain/incident/routing.ts DRIVER_REPORT_ROUTES).
export const issueCategoryEnum = pgEnum("issue_category", [
  "tire",
  "engine",
  "brakes",
  "accident",
  "fuel_system",
  "other",
  "delivery",
  "police",
  "medical",
]);
export const issueSourceEnum = pgEnum("issue_source", ["driver", "alert", "inspection", "fuel"]);
export const issueStatusEnum = pgEnum("issue_status", ["open", "in_work_order", "resolved"]);

export const issues = pgTable("issues", {
  id: text("id").primaryKey(),
  vehicleId: text("vehicle_id").notNull().references(() => vehicles.id),
  category: issueCategoryEnum("category").notNull(),
  source: issueSourceEnum("source").notNull(),
  severity: severityEnum("severity").notNull(),
  descriptionAr: text("description_ar"),
  descriptionEn: text("description_en"),
  canContinue: boolean("can_continue"),
  hasPhoto: boolean("has_photo").notNull().default(false),
  hasVoiceNote: boolean("has_voice_note").notNull().default(false),
  reportedByDriverId: text("reported_by_driver_id").references(() => drivers.id),
  status: issueStatusEnum("status").notNull().default("open"),
  workOrderId: text("work_order_id"),
  incidentId: text("incident_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
}, (t) => [index("issues_vehicle_idx").on(t.vehicleId)]).enableRLS();

// Work order lifecycle (D9).
export const workOrderStatusEnum = pgEnum("work_order_status", [
  "open",
  "assigned",
  "in_progress", // checked in: diagnosis and quote
  "repairing",
  "waiting_parts",
  "completed",
  "closed",
  "cancelled",
]);

export const woKindEnum = pgEnum("wo_kind", ["fault", "preventive"]);
// A quote at or above the approval limit (Settings → Alert rules) waits for
// Finance. Null: no quote yet, or under the limit.
export const quoteApprovalEnum = pgEnum("quote_approval", ["pending", "approved", "rejected"]);
// How it ended: "no fault found" and "done elsewhere" don't count as repairs.
export const woResolutionEnum = pgEnum("wo_resolution", ["fixed", "no_fault", "done_elsewhere"]);

export const workOrders = pgTable("work_orders", {
  id: text("id").primaryKey(),
  number: serial("number").notNull(), // shown as WO-2001
  vehicleId: text("vehicle_id").notNull().references(() => vehicles.id),
  workshopId: text("workshop_id").references(() => workshops.id),
  titleAr: text("title_ar").notNull(),
  titleEn: text("title_en").notNull(),
  status: workOrderStatusEnum("status").notNull().default("open"),
  incidentId: text("incident_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }), // vehicle checked in → downtime starts
  completedAt: timestamp("completed_at", { withTimezone: true }),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  costSar: real("cost_sar"),
  // The office person looking after it (who opened it, or who it was handed over to).
  ownerUserId: text("owner_user_id").references(() => users.id),
  // What the New WO form picked (domain/maintenance/faults.ts). Null on
  // older orders: those are read from their title (serviceOfTitle).
  kind: woKindEnum("kind"),
  serviceKeys: text("service_keys").array(), // preventive: oil, tires, …
  system: text("system"), // fault: engine, brakes, …
  symptom: text("symptom"),
  canContinue: boolean("can_continue"),
  note: text("note"),
  // How many files are in work_order_files.
  attachments: integer("attachments").notNull().default(0),
  // The workshop's quote (parts + labor) and Finance's answer when it needs one.
  quotePartsSar: real("quote_parts_sar"),
  quoteLaborSar: real("quote_labor_sar"),
  approval: quoteApprovalEnum("approval"),
  approvalByUserId: text("approval_by_user_id").references(() => users.id),
  approvalAt: timestamp("approval_at", { withTimezone: true }),
  etaAt: timestamp("eta_at", { withTimezone: true }), // when the workshop says it'll be ready
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }), // the day the vehicle is booked in
  // Final cost split; costSar stays the total.
  partsSar: real("parts_sar"),
  laborSar: real("labor_sar"),
  resolution: woResolutionEnum("resolution"),
  // Accidents: Najm report and the insurance claim.
  najmReportNo: text("najm_report_no"),
  insurer: text("insurer"),
  claimNo: text("claim_no"),
  // The maintenance cycle (docs/ux/maintenance-cycle.md): the workshop's
  // invoice / job card number, entered with the final cost on `completed`.
  invoiceNo: text("invoice_no"),
  quotedAt: timestamp("quoted_at", { withTimezone: true }), // quote entered
  repairStartedAt: timestamp("repair_started_at", { withTimezone: true }), // first move to repairing
  // Who confirmed the drop-off and the pickup: "driver" (app) or "office".
  arrivedBy: text("arrived_by").$type<CycleBy>(),
  collectedBy: text("collected_by").$type<CycleBy>(),
  // The driver's pickup: odometer, "Is the vehicle OK?" and why not.
  pickupOdometerKm: integer("pickup_odometer_km"),
  pickupOk: boolean("pickup_ok"),
  pickupNote: text("pickup_note"),
}, (t) => [index("work_orders_vehicle_idx").on(t.vehicleId)]).enableRLS();

// Raw file bytes. Kept in Postgres so storage costs nothing extra; uploads
// are capped at 4 MB each (images are shrunk in the browser first).
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

// Photos, PDFs and voice notes on a work order. work_orders.attachments is
// kept as their count.
export const workOrderFiles = pgTable("work_order_files", {
  id: text("id").primaryKey(),
  workOrderId: text("work_order_id").notNull().references(() => workOrders.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type").notNull(),
  size: integer("size").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  createdByUserId: text("created_by_user_id").references(() => users.id),
}, (t) => [index("work_order_files_wo_idx").on(t.workOrderId)]).enableRLS();

// A scan of a renewed document (istimara, card...), kept like work-order files.
export const documentFiles = pgTable("document_files", {
  id: text("id").primaryKey(),
  documentId: text("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: text("type").notNull(),
  size: integer("size").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  createdByUserId: text("created_by_user_id").references(() => users.id),
  // SHA-256 of the bytes: one scan can't be filed against two documents.
  sha256: text("sha256"),
}, (t) => [index("document_files_doc_idx").on(t.documentId), uniqueIndex("document_files_sha256_idx").on(t.sha256)]).enableRLS();

// Every renewal (or a missing document filed for the first time): what
// changed, what it cost and which scan proves it. Saved with the file in one
// transaction, so a renewal never exists without its PDF.
export const documentRenewals = pgTable("document_renewals", {
  id: text("id").primaryKey(),
  documentId: text("document_id").notNull().references(() => documents.id, { onDelete: "cascade" }),
  previousNumber: text("previous_number"), // null = first filing
  newNumber: text("new_number").notNull(),
  previousExpiresAt: date("previous_expires_at", { mode: "date" }),
  newExpiresAt: date("new_expires_at", { mode: "date" }).notNull(),
  costSar: real("cost_sar").notNull(),
  fileId: text("file_id").notNull().references(() => documentFiles.id),
  byUserId: text("by_user_id").references(() => users.id),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("document_renewals_doc_idx").on(t.documentId)]).enableRLS();

// =====================================================================
// P4: trips, dispatch, messages
// =====================================================================

// Trip lifecycle (D10).
export const tripStatusEnum = pgEnum("trip_status", [
  "planned",
  "assigned",
  "in_progress",
  "delivered",
  "failed",
  "cancelled",
]);

export const trips = pgTable("trips", {
  id: text("id").primaryKey(),
  number: serial("number").notNull(), // shown as SH-5001
  branchId: text("branch_id").notNull().references(() => branches.id),
  customerAr: text("customer_ar").notNull(),
  customerEn: text("customer_en").notNull(),
  destinationId: text("destination_id").notNull(), // simulator/places.ts
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  windowEnd: timestamp("window_end", { withTimezone: true }).notNull(),
  weightKg: integer("weight_kg").notNull(),
  vehicleId: text("vehicle_id").references(() => vehicles.id),
  driverId: text("driver_id").references(() => drivers.id),
  status: tripStatusEnum("status").notNull().default("planned"),
  // Set when the vehicle went down (D10: Assigned → Planned). The dispatch
  // board lists these first, with where they came from and why.
  needsReassignment: boolean("needs_reassignment").notNull().default(false),
  previousVehicleId: text("previous_vehicle_id"),
  incidentId: text("incident_id"),
  startedAt: timestamp("started_at", { withTimezone: true }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  podPhoto: boolean("pod_photo").notNull().default(false),
  // Shipment details (docs/ux/shipments.md). The table keeps its old name
  // "trips"; in the UI every row is a shipment (SH-####).
  pickupId: text("pickup_id"), // simulator/places.ts; null = the branch depot
  customerRef: text("customer_ref"), // the customer's own reference / waybill
  cargo: text("cargo"),
  recipientName: text("recipient_name"),
  recipientPhone: text("recipient_phone"),
  addressNote: text("address_note"),
  cancelReason: text("cancel_reason"),
  // Last failed delivery attempt (driver's reason); the shipment goes back to
  // "Needs a vehicle" with a "delivery failed" badge.
  failReason: text("fail_reason"),
  // Planned pickup, when the vehicle still has to collect it (a shipment
  // added after the vehicle left). Null = loaded before the route started.
  pickupPlannedAt: timestamp("pickup_planned_at", { withTimezone: true }),
  // The driver confirmed it (acknowledged the "new shipment" card, or got it
  // in the morning plan). Assigned → Confirmed.
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  // Planned arrival at this stop. A vehicle's route for the day is its trips
  // in this order (null while the trip has no vehicle).
  plannedAt: timestamp("planned_at", { withTimezone: true }),
  // The dispatcher looking after it (who assigned it, or who it was handed over to).
  ownerUserId: text("owner_user_id").references(() => users.id),
}, (t) => [index("trips_vehicle_idx").on(t.vehicleId), index("trips_driver_idx").on(t.driverId)]).enableRLS();

// Messages between the office and a driver. Office → driver messages are
// usually templates (a key + params) so they can be shown in the driver's
// own language without a paid translation service.
export const messages = pgTable("messages", {
  id: text("id").primaryKey(),
  driverId: text("driver_id").notNull().references(() => drivers.id),
  fromDriver: boolean("from_driver").notNull(),
  fromUserId: text("from_user_id").references(() => users.id),
  templateKey: text("template_key"),
  params: jsonb("params").$type<Record<string, string>>().notNull().default({}),
  body: text("body"), // free text (not translated)
  tripId: text("trip_id"),
  incidentId: text("incident_id"),
  // Full-screen "change card" in the driver app until acknowledged.
  requiresAck: boolean("requires_ack").notNull().default(false),
  acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
}, (t) => [index("messages_driver_idx").on(t.driverId)]).enableRLS();

// In-app notifications for one office user (the bell in the header), e.g.
// "Omar assigned you INC-1042". Push delivery is not built yet; this is the
// in-app part every flow writes to.
// Small key/value store for app state, e.g. when the rules engine last ran.
export const systemState = pgTable("system_state", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
}).enableRLS();

export type QuoteApproval = (typeof quoteApprovalEnum.enumValues)[number];
export type WoResolution = (typeof woResolutionEnum.enumValues)[number];
export type CycleBy = "driver" | "office";
export type Alert = typeof alerts.$inferSelect;
export type Incident = typeof incidents.$inferSelect;
export type IncidentStatus = (typeof incidentStatusEnum.enumValues)[number];
export type CloseKind = (typeof closeKindEnum.enumValues)[number];
export type CloseReason = (typeof closeReasonEnum.enumValues)[number];
export type AlertType = (typeof alertTypeEnum.enumValues)[number];
export type Severity = (typeof severityEnum.enumValues)[number];
export type FuelTransaction = typeof fuelTransactions.$inferSelect;
export type FuelVerdict = (typeof fuelVerdictEnum.enumValues)[number];
export type FuelType = (typeof fuelTypeEnum.enumValues)[number];
export type Issue = typeof issues.$inferSelect;
export type IssueCategory = (typeof issueCategoryEnum.enumValues)[number];
export type WorkOrder = typeof workOrders.$inferSelect;
export type NewWorkOrder = typeof workOrders.$inferInsert;
export type WoKind = (typeof woKindEnum.enumValues)[number];
export type WorkOrderStatus = (typeof workOrderStatusEnum.enumValues)[number];
// A shipment's history: created, assigned, edited, cancelled, delivery
// failed... shown as a timeline on the shipment page.
export const shipmentEvents = pgTable("shipment_events", {
  id: text("id").primaryKey(),
  tripId: text("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  at: timestamp("at", { withTimezone: true }).notNull(),
  kind: text("kind").notNull(),
  data: jsonb("data").$type<Record<string, string | number | null>>().notNull().default({}),
  userId: text("user_id").references(() => users.id),
  driverId: text("driver_id").references(() => drivers.id),
}, (t) => [index("shipment_events_trip_idx").on(t.tripId)]).enableRLS();

// Rows of a CSV import that weren't imported (still had problems), kept for
// the person who imported them until they fix and import them or delete them.
export const importPending = pgTable("import_pending", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  fileName: text("file_name").notNull(),
  rowNumber: integer("row_number").notNull(), // line in the file
  values: jsonb("values").$type<Record<string, string>>().notNull(),
}, (t) => [index("import_pending_user_idx").on(t.userId)]).enableRLS();

// Reports → custom reports saved under a name (docs/ux/reports.md, Flow 4).
// config is the builder's query string (source, group, measures, period…),
// so a saved report opens exactly as it was built.
export const savedReports = pgTable("saved_reports", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  config: text("config").notNull(),
  shared: boolean("shared").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
}, (t) => [index("saved_reports_user_idx").on(t.userId)]).enableRLS();

export type SavedReport = typeof savedReports.$inferSelect;

export type Trip = typeof trips.$inferSelect;
export type ShipmentEvent = typeof shipmentEvents.$inferSelect;
export type TripStatus = (typeof tripStatusEnum.enumValues)[number];
export type Message = typeof messages.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type Language = (typeof languageEnum.enumValues)[number];
export type SafetyCheck = typeof safetyChecks.$inferSelect;
export type SafetyAnswer = (typeof safetyAnswerEnum.enumValues)[number];

export type Branch = typeof branches.$inferSelect;
export type Invite = typeof invites.$inferSelect;
export type User = typeof users.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Driver = typeof drivers.$inferSelect;
export type Document = typeof documents.$inferSelect;
export type Role = (typeof roleEnum.enumValues)[number];
export type VehicleStatus = (typeof vehicleStatusEnum.enumValues)[number];
export type DocumentType = (typeof documentTypeEnum.enumValues)[number];
