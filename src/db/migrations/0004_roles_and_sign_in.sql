CREATE TABLE "driver_pin_resets" (
	"id" text PRIMARY KEY NOT NULL,
	"driver_id" text NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"tries" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "driver_pin_resets" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "incidents" ALTER COLUMN "owner_role" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE text;--> statement-breakpoint
-- Retired roles (docs/ux/sign-in-and-roles.md): owner → admin, fuel_controller → ops_manager.
UPDATE "users" SET "role" = 'admin' WHERE "role" = 'owner';--> statement-breakpoint
UPDATE "users" SET "role" = 'ops_manager' WHERE "role" = 'fuel_controller';--> statement-breakpoint
UPDATE "incidents" SET "owner_role" = 'admin' WHERE "owner_role" = 'owner';--> statement-breakpoint
UPDATE "incidents" SET "owner_role" = 'ops_manager' WHERE "owner_role" = 'fuel_controller';--> statement-breakpoint
DROP TYPE "public"."role";--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('admin', 'ops_manager', 'dispatcher', 'maintenance', 'finance');--> statement-breakpoint
ALTER TABLE "incidents" ALTER COLUMN "owner_role" SET DATA TYPE "public"."role" USING "owner_role"::"public"."role";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE "public"."role" USING "role"::"public"."role";--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "pin_failed_tries" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "drivers" ADD COLUMN "pin_locked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "failed_sign_ins" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "locked_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "driver_pin_resets" ADD CONSTRAINT "driver_pin_resets_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "driver_pin_resets_driver_idx" ON "driver_pin_resets" USING btree ("driver_id");