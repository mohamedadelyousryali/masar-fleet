-- Shipments (docs/ux/shipments.md): pickup, customer ref, cargo, recipient,
-- cancel/fail reasons, planned pickup, and a history table.
CREATE TABLE "shipment_events" (
	"id" text PRIMARY KEY NOT NULL,
	"trip_id" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"kind" text NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"user_id" text,
	"driver_id" text
);
--> statement-breakpoint
ALTER TABLE "shipment_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "pickup_id" text;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "customer_ref" text;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "cargo" text;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "recipient_name" text;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "recipient_phone" text;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "address_note" text;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "cancel_reason" text;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "fail_reason" text;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "pickup_planned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "shipment_events" ADD CONSTRAINT "shipment_events_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipment_events" ADD CONSTRAINT "shipment_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shipment_events" ADD CONSTRAINT "shipment_events_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "shipment_events_trip_idx" ON "shipment_events" USING btree ("trip_id");