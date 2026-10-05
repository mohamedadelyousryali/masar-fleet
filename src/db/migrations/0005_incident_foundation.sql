-- Incidents foundation (docs/ux/incidents.md, checklist group A).
-- 1. Retired alert types: "idle too long" is gone, expired documents are
--    handled in Compliance. Their alerts and incidents are removed, and
--    links to those incidents are cleared.
CREATE TEMP TABLE "retired_incidents" AS SELECT "id" FROM "incidents" WHERE "primary_type"::text IN ('idle_too_long', 'document_expired');--> statement-breakpoint
DELETE FROM "alerts" WHERE "type"::text IN ('idle_too_long', 'document_expired') OR "incident_id" IN (SELECT "id" FROM "retired_incidents");--> statement-breakpoint
DELETE FROM "incident_events" WHERE "incident_id" IN (SELECT "id" FROM "retired_incidents");--> statement-breakpoint
DELETE FROM "fuel_investigations" WHERE "incident_id" IN (SELECT "id" FROM "retired_incidents");--> statement-breakpoint
UPDATE "trips" SET "incident_id" = NULL WHERE "incident_id" IN (SELECT "id" FROM "retired_incidents");--> statement-breakpoint
UPDATE "messages" SET "incident_id" = NULL WHERE "incident_id" IN (SELECT "id" FROM "retired_incidents");--> statement-breakpoint
UPDATE "work_orders" SET "incident_id" = NULL WHERE "incident_id" IN (SELECT "id" FROM "retired_incidents");--> statement-breakpoint
UPDATE "issues" SET "incident_id" = NULL WHERE "incident_id" IN (SELECT "id" FROM "retired_incidents");--> statement-breakpoint
DELETE FROM "incidents" WHERE "id" IN (SELECT "id" FROM "retired_incidents");--> statement-breakpoint
DROP TABLE "retired_incidents";--> statement-breakpoint
ALTER TABLE "alerts" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "incidents" ALTER COLUMN "primary_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."alert_type";--> statement-breakpoint
CREATE TYPE "public"."alert_type" AS ENUM('fuel_anomaly', 'fault_code', 'tracker_offline', 'wasl_not_transmitting', 'driver_issue', 'sos', 'hard_impact');--> statement-breakpoint
ALTER TABLE "alerts" ALTER COLUMN "type" SET DATA TYPE "public"."alert_type" USING "type"::"public"."alert_type";--> statement-breakpoint
ALTER TABLE "incidents" ALTER COLUMN "primary_type" SET DATA TYPE "public"."alert_type" USING "primary_type"::"public"."alert_type";--> statement-breakpoint

-- 2. The named assignee: owner_user_id becomes assignee_user_id, and the
--    time someone took it becomes assigned_at (the time limit restarts there).
ALTER TABLE "incidents" DROP CONSTRAINT "incidents_owner_user_id_users_id_fk";--> statement-breakpoint
ALTER TABLE "incidents" RENAME COLUMN "owner_user_id" TO "assignee_user_id";--> statement-breakpoint
ALTER TABLE "incidents" RENAME COLUMN "acknowledged_at" TO "assigned_at";--> statement-breakpoint
ALTER TABLE "incidents" ADD CONSTRAINT "incidents_assignee_user_id_users_id_fk" FOREIGN KEY ("assignee_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint

-- 3. Close outcome and escalation step.
CREATE TYPE "public"."close_kind" AS ENUM('no_action', 'quick_fix', 'hand_off', 'auto_cleared');--> statement-breakpoint
CREATE TYPE "public"."close_reason" AS ENUM('data_error', 'already_fixed', 'duplicate', 'pressed_by_mistake');--> statement-breakpoint
ALTER TABLE "incidents" ADD COLUMN "close_kind" "close_kind";--> statement-breakpoint
ALTER TABLE "incidents" ADD COLUMN "close_reason" "close_reason";--> statement-breakpoint
ALTER TABLE "incidents" ADD COLUMN "close_note" text;--> statement-breakpoint
ALTER TABLE "incidents" ADD COLUMN "escalation_level" integer DEFAULT 0 NOT NULL;--> statement-breakpoint

-- 4. Statuses: open / escalated → open; acknowledged / in progress → assigned
--    (open again if nobody is named); resolved / closed / dismissed → closed,
--    with the outcome taken from the old resolution text.
ALTER TABLE "incidents" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "incidents" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
UPDATE "incidents" SET "escalation_level" = 1 WHERE "status" = 'escalated';--> statement-breakpoint
UPDATE "incidents" SET "close_kind" = 'no_action', "close_note" = "resolution" WHERE "status" = 'dismissed';--> statement-breakpoint
UPDATE "incidents" SET "close_kind" = 'auto_cleared' WHERE "status" IN ('resolved', 'closed') AND "resolution" IN ('auto_cleared', 'compliance_cleared');--> statement-breakpoint
UPDATE "incidents" SET "close_kind" = 'hand_off' WHERE "status" IN ('resolved', 'closed') AND "resolution" = 'work_order_closed';--> statement-breakpoint
UPDATE "incidents" SET "close_kind" = 'no_action', "close_reason" = 'data_error' WHERE "status" IN ('resolved', 'closed') AND "resolution" = 'fuel_data_error';--> statement-breakpoint
UPDATE "incidents" SET "close_kind" = 'no_action' WHERE "status" IN ('resolved', 'closed') AND "resolution" = 'fuel_ok';--> statement-breakpoint
UPDATE "incidents" SET "close_kind" = 'quick_fix', "close_note" = "resolution" WHERE "status" IN ('resolved', 'closed') AND "close_kind" IS NULL;--> statement-breakpoint
UPDATE "incidents" SET "closed_at" = COALESCE("resolved_at", "closed_at", "opened_at") WHERE "status" IN ('resolved', 'closed', 'dismissed');--> statement-breakpoint
UPDATE "incidents" SET "status" = CASE
  WHEN "status" IN ('resolved', 'closed', 'dismissed') THEN 'closed'
  WHEN "status" IN ('acknowledged', 'in_progress') AND "assignee_user_id" IS NOT NULL THEN 'assigned'
  ELSE 'open'
END;--> statement-breakpoint
DROP TYPE "public"."incident_status";--> statement-breakpoint
CREATE TYPE "public"."incident_status" AS ENUM('open', 'assigned', 'closed');--> statement-breakpoint
ALTER TABLE "incidents" ALTER COLUMN "status" SET DATA TYPE "public"."incident_status" USING "status"::"public"."incident_status";--> statement-breakpoint
ALTER TABLE "incidents" ALTER COLUMN "status" SET DEFAULT 'open'::"public"."incident_status";--> statement-breakpoint
ALTER TABLE "incidents" DROP COLUMN "resolved_at";--> statement-breakpoint
ALTER TABLE "incidents" DROP COLUMN "resolution";
