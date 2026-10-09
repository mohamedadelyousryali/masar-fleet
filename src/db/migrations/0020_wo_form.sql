CREATE TYPE "public"."wo_kind" AS ENUM('fault', 'preventive');--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "kind" "wo_kind";--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "service_keys" text[];--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "system" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "symptom" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "can_continue" boolean;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "attachments" integer DEFAULT 0 NOT NULL;