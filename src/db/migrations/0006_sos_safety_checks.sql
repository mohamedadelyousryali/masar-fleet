-- SOS or accident (docs/ux/incidents.md, Flow 5): every "Are you OK?" check
-- on a driver's phone, with its answer and the incident it raised (if any).
CREATE TYPE "public"."safety_answer" AS ENUM('ok', 'help', 'hurt', 'no_answer');--> statement-breakpoint
CREATE TYPE "public"."safety_channel" AS ENUM('app', 'sms');--> statement-breakpoint
CREATE TABLE "safety_checks" (
	"id" text PRIMARY KEY NOT NULL,
	"driver_id" text NOT NULL,
	"vehicle_id" text NOT NULL,
	"trigger" "alert_type" NOT NULL,
	"channel" "safety_channel" DEFAULT 'app' NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"answer" "safety_answer",
	"answered_at" timestamp with time zone,
	"incident_id" text,
	"lat" real,
	"lng" real,
	"closed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "safety_checks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "safety_checks" ADD CONSTRAINT "safety_checks_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "safety_checks" ADD CONSTRAINT "safety_checks_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "safety_checks_driver_idx" ON "safety_checks" USING btree ("driver_id");