CREATE TYPE "public"."alert_type" AS ENUM('fuel_anomaly', 'fault_code', 'idle_too_long', 'tracker_offline', 'driver_issue');--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('istimara', 'insurance', 'fahas', 'operating_card', 'license', 'iqama', 'driver_card');--> statement-breakpoint
CREATE TYPE "public"."driver_status" AS ENUM('on_duty', 'off_duty', 'on_leave');--> statement-breakpoint
CREATE TYPE "public"."fuel_source" AS ENUM('card', 'driver_log');--> statement-breakpoint
CREATE TYPE "public"."fuel_verdict" AS ENUM('fraud', 'mechanical', 'behavior', 'data_error', 'ok');--> statement-breakpoint
CREATE TYPE "public"."incident_status" AS ENUM('open', 'acknowledged', 'escalated', 'in_progress', 'resolved', 'closed', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."issue_category" AS ENUM('tire', 'engine', 'brakes', 'accident', 'fuel_system', 'other');--> statement-breakpoint
CREATE TYPE "public"."issue_source" AS ENUM('driver', 'alert', 'inspection');--> statement-breakpoint
CREATE TYPE "public"."issue_status" AS ENUM('open', 'in_work_order', 'resolved');--> statement-breakpoint
CREATE TYPE "public"."language" AS ENUM('ar', 'en', 'ur', 'hi', 'bn');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('admin', 'ops_manager', 'dispatcher', 'maintenance', 'fuel_controller', 'owner');--> statement-breakpoint
CREATE TYPE "public"."severity" AS ENUM('critical', 'high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "public"."trip_status" AS ENUM('planned', 'assigned', 'in_progress', 'delivered', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."vehicle_status" AS ENUM('active', 'in_maintenance', 'blocked', 'out_of_service', 'retired');--> statement-breakpoint
CREATE TYPE "public"."vehicle_type" AS ENUM('heavy_truck', 'light_truck', 'van', 'pickup');--> statement-breakpoint
CREATE TYPE "public"."work_order_status" AS ENUM('open', 'assigned', 'in_progress', 'waiting_parts', 'completed', 'closed', 'cancelled');--> statement-breakpoint
CREATE TABLE "alerts" (
	"id" text PRIMARY KEY NOT NULL,
	"type" "alert_type" NOT NULL,
	"severity" "severity" NOT NULL,
	"vehicle_id" text NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"fired_at" timestamp with time zone NOT NULL,
	"incident_id" text
);
--> statement-breakpoint
ALTER TABLE "alerts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "branches" (
	"id" text PRIMARY KEY NOT NULL,
	"name_ar" text NOT NULL,
	"name_en" text NOT NULL,
	"lat" real NOT NULL,
	"lng" real NOT NULL
);
--> statement-breakpoint
ALTER TABLE "branches" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "documents" (
	"id" text PRIMARY KEY NOT NULL,
	"type" "document_type" NOT NULL,
	"vehicle_id" text,
	"driver_id" text,
	"number" text NOT NULL,
	"expires_at" date NOT NULL
);
--> statement-breakpoint
ALTER TABLE "documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "driver_assignments" (
	"id" text PRIMARY KEY NOT NULL,
	"vehicle_id" text NOT NULL,
	"driver_id" text NOT NULL,
	"started_at" timestamp NOT NULL,
	"ended_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "driver_assignments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "drivers" (
	"id" text PRIMARY KEY NOT NULL,
	"branch_id" text NOT NULL,
	"name_ar" text NOT NULL,
	"name_en" text NOT NULL,
	"phone" text NOT NULL,
	"nationality" text NOT NULL,
	"language" "language" NOT NULL,
	"status" "driver_status" DEFAULT 'off_duty' NOT NULL,
	"score" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "drivers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "fuel_investigations" (
	"id" text PRIMARY KEY NOT NULL,
	"incident_id" text NOT NULL,
	"vehicle_id" text NOT NULL,
	"transaction_id" text,
	"verdict" "fuel_verdict",
	"note" text,
	"decided_by_user_id" text,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "fuel_investigations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "fuel_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"vehicle_id" text NOT NULL,
	"driver_id" text,
	"at" timestamp with time zone NOT NULL,
	"liters" real NOT NULL,
	"amount_sar" real NOT NULL,
	"station_name_ar" text NOT NULL,
	"station_name_en" text NOT NULL,
	"station_lat" real NOT NULL,
	"station_lng" real NOT NULL,
	"vehicle_lat" real NOT NULL,
	"vehicle_lng" real NOT NULL,
	"odometer_km" integer NOT NULL,
	"source" "fuel_source" NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fuel_transactions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "incident_events" (
	"id" text PRIMARY KEY NOT NULL,
	"incident_id" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"kind" text NOT NULL,
	"actor_user_id" text,
	"actor_driver_id" text,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "incident_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "incidents" (
	"id" text PRIMARY KEY NOT NULL,
	"number" serial NOT NULL,
	"vehicle_id" text NOT NULL,
	"primary_type" "alert_type" NOT NULL,
	"severity" "severity" NOT NULL,
	"status" "incident_status" DEFAULT 'open' NOT NULL,
	"owner_role" "role" NOT NULL,
	"owner_user_id" text,
	"opened_at" timestamp with time zone NOT NULL,
	"acknowledged_at" timestamp with time zone,
	"resolved_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"sla_minutes" integer NOT NULL,
	"resolution" text,
	"scripted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "incidents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "issues" (
	"id" text PRIMARY KEY NOT NULL,
	"vehicle_id" text NOT NULL,
	"category" "issue_category" NOT NULL,
	"source" "issue_source" NOT NULL,
	"severity" "severity" NOT NULL,
	"description_ar" text,
	"description_en" text,
	"can_continue" boolean,
	"has_photo" boolean DEFAULT false NOT NULL,
	"has_voice_note" boolean DEFAULT false NOT NULL,
	"reported_by_driver_id" text,
	"status" "issue_status" DEFAULT 'open' NOT NULL,
	"work_order_id" text,
	"incident_id" text,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "issues" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "messages" (
	"id" text PRIMARY KEY NOT NULL,
	"driver_id" text NOT NULL,
	"from_driver" boolean NOT NULL,
	"from_user_id" text,
	"template_key" text,
	"params" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"body" text,
	"trip_id" text,
	"incident_id" text,
	"requires_ack" boolean DEFAULT false NOT NULL,
	"acknowledged_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "system_state" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "system_state" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "trips" (
	"id" text PRIMARY KEY NOT NULL,
	"number" serial NOT NULL,
	"branch_id" text NOT NULL,
	"customer_ar" text NOT NULL,
	"customer_en" text NOT NULL,
	"destination_id" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"window_end" timestamp with time zone NOT NULL,
	"weight_kg" integer NOT NULL,
	"vehicle_id" text,
	"driver_id" text,
	"status" "trip_status" DEFAULT 'planned' NOT NULL,
	"needs_reassignment" boolean DEFAULT false NOT NULL,
	"previous_vehicle_id" text,
	"incident_id" text,
	"started_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"pod_photo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "trips" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name_ar" text NOT NULL,
	"name_en" text NOT NULL,
	"role" "role" NOT NULL,
	"branch_id" text
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" text PRIMARY KEY NOT NULL,
	"branch_id" text NOT NULL,
	"plate_letters" text NOT NULL,
	"plate_number" text NOT NULL,
	"vin" text NOT NULL,
	"sequence_number" text NOT NULL,
	"make" text NOT NULL,
	"model" text NOT NULL,
	"year" integer NOT NULL,
	"type" "vehicle_type" NOT NULL,
	"capacity_kg" integer NOT NULL,
	"tank_liters" integer NOT NULL,
	"odometer_km" integer NOT NULL,
	"status" "vehicle_status" DEFAULT 'active' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vehicles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "work_orders" (
	"id" text PRIMARY KEY NOT NULL,
	"number" serial NOT NULL,
	"vehicle_id" text NOT NULL,
	"workshop_id" text,
	"title_ar" text NOT NULL,
	"title_en" text NOT NULL,
	"status" "work_order_status" DEFAULT 'open' NOT NULL,
	"incident_id" text,
	"created_at" timestamp with time zone NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"cost_sar" real
);
--> statement-breakpoint
ALTER TABLE "work_orders" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "workshops" (
	"id" text PRIMARY KEY NOT NULL,
	"branch_id" text NOT NULL,
	"name_ar" text NOT NULL,
	"name_en" text NOT NULL,
	"internal" boolean NOT NULL
);
--> statement-breakpoint
ALTER TABLE "workshops" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_assignments" ADD CONSTRAINT "driver_assignments_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_assignments" ADD CONSTRAINT "driver_assignments_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drivers" ADD CONSTRAINT "drivers_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fuel_investigations" ADD CONSTRAINT "fuel_investigations_incident_id_incidents_id_fk" FOREIGN KEY ("incident_id") REFERENCES "public"."incidents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fuel_investigations" ADD CONSTRAINT "fuel_investigations_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fuel_investigations" ADD CONSTRAINT "fuel_investigations_transaction_id_fuel_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."fuel_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fuel_investigations" ADD CONSTRAINT "fuel_investigations_decided_by_user_id_users_id_fk" FOREIGN KEY ("decided_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fuel_transactions" ADD CONSTRAINT "fuel_transactions_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fuel_transactions" ADD CONSTRAINT "fuel_transactions_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "incident_events" ADD CONSTRAINT "incident_events_incident_id_incidents_id_fk" FOREIGN KEY ("incident_id") REFERENCES "public"."incidents"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issues" ADD CONSTRAINT "issues_reported_by_driver_id_drivers_id_fk" FOREIGN KEY ("reported_by_driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_from_user_id_users_id_fk" FOREIGN KEY ("from_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_workshop_id_workshops_id_fk" FOREIGN KEY ("workshop_id") REFERENCES "public"."workshops"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workshops" ADD CONSTRAINT "workshops_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;