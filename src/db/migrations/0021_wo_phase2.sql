CREATE TYPE "public"."quote_approval" AS ENUM('pending', 'approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."wo_resolution" AS ENUM('fixed', 'no_fault', 'done_elsewhere');--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "quote_parts_sar" real;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "quote_labor_sar" real;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "approval" "quote_approval";--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "approval_by_user_id" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "approval_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "eta_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "parts_sar" real;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "labor_sar" real;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "resolution" "wo_resolution";--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "najm_report_no" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "insurer" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "claim_no" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_approval_by_user_id_users_id_fk" FOREIGN KEY ("approval_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;