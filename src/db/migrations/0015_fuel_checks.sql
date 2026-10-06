ALTER TABLE "fuel_investigations" ADD COLUMN "driver_id" text;--> statement-breakpoint
ALTER TABLE "fuel_investigations" ADD COLUMN "asked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fuel_investigations" ADD COLUMN "driver_answer" text;--> statement-breakpoint
ALTER TABLE "fuel_investigations" ADD COLUMN "first_decided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "fuel_investigations" ADD COLUMN "work_order_id" text;--> statement-breakpoint
ALTER TABLE "fuel_investigations" ADD CONSTRAINT "fuel_investigations_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fuel_investigations_driver_idx" ON "fuel_investigations" USING btree ("driver_id");