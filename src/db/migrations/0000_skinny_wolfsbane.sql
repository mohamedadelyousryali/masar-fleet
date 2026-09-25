CREATE TYPE "public"."document_type" AS ENUM('istimara', 'insurance', 'fahas', 'operating_card', 'license', 'iqama', 'driver_card');--> statement-breakpoint
CREATE TYPE "public"."driver_status" AS ENUM('on_duty', 'off_duty', 'on_leave');--> statement-breakpoint
CREATE TYPE "public"."language" AS ENUM('ar', 'en', 'ur', 'hi', 'bn');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('admin', 'ops_manager', 'dispatcher', 'maintenance', 'fuel_controller', 'owner');--> statement-breakpoint
CREATE TYPE "public"."vehicle_status" AS ENUM('active', 'in_maintenance', 'blocked', 'out_of_service', 'retired');--> statement-breakpoint
CREATE TYPE "public"."vehicle_type" AS ENUM('heavy_truck', 'light_truck', 'van', 'pickup');--> statement-breakpoint
CREATE TABLE "branches" (
	"id" text PRIMARY KEY NOT NULL,
	"name_ar" text NOT NULL,
	"name_en" text NOT NULL,
	"lat" real NOT NULL,
	"lng" real NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" text PRIMARY KEY NOT NULL,
	"type" "document_type" NOT NULL,
	"vehicle_id" text,
	"driver_id" text,
	"number" text NOT NULL,
	"expires_at" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "driver_assignments" (
	"id" text PRIMARY KEY NOT NULL,
	"vehicle_id" text NOT NULL,
	"driver_id" text NOT NULL,
	"started_at" timestamp NOT NULL,
	"ended_at" timestamp
);
--> statement-breakpoint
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
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name_ar" text NOT NULL,
	"name_en" text NOT NULL,
	"role" "role" NOT NULL,
	"branch_id" text
);
--> statement-breakpoint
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
ALTER TABLE "documents" ADD CONSTRAINT "documents_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_assignments" ADD CONSTRAINT "driver_assignments_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_assignments" ADD CONSTRAINT "driver_assignments_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drivers" ADD CONSTRAINT "drivers_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_branch_id_branches_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE no action ON UPDATE no action;