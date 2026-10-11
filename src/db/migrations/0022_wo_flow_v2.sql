ALTER TYPE "public"."issue_source" ADD VALUE 'fuel';--> statement-breakpoint
ALTER TYPE "public"."work_order_status" ADD VALUE 'repairing' BEFORE 'waiting_parts';--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "scheduled_at" timestamp with time zone;