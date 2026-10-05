-- Incident rules (docs/ux/incidents.md, checklist group B).
-- 1. Driver reports are routed by category: delivery (Dispatcher), police
--    and medical (Ops Manager, High).
ALTER TYPE "public"."issue_category" ADD VALUE 'delivery';--> statement-breakpoint
ALTER TYPE "public"."issue_category" ADD VALUE 'police';--> statement-breakpoint
ALTER TYPE "public"."issue_category" ADD VALUE 'medical';--> statement-breakpoint

-- 2. An alert on a vehicle in the workshop goes on its open work order
--    instead of opening an incident.
ALTER TABLE "alerts" ADD COLUMN "work_order_id" text;
