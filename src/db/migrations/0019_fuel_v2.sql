CREATE TYPE "public"."fuel_type" AS ENUM('diesel', 'gasoline_91', 'gasoline_95');--> statement-breakpoint
ALTER TABLE "fuel_transactions" ALTER COLUMN "vehicle_lat" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "fuel_transactions" ALTER COLUMN "vehicle_lng" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "fuel_transactions" ADD COLUMN "fuel_type" "fuel_type";--> statement-breakpoint
ALTER TABLE "fuel_transactions" ADD COLUMN "vat_sar" real;--> statement-breakpoint
ALTER TABLE "fuel_transactions" ADD COLUMN "has_receipt" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "fuel_type" "fuel_type" DEFAULT 'diesel' NOT NULL;--> statement-breakpoint
UPDATE "vehicles" SET "fuel_type" = 'gasoline_91' WHERE "type" IN ('van', 'pickup');
