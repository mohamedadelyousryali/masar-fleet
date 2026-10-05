-- Escalation (docs/ux/incidents.md, Flow 3, checklist group D).
-- acted_at: when the assignee first acted on the current assignment; until
-- then the time limit keeps running. escalated_at: when the current step on
-- the ladder (or the last Admin reminder) started.
ALTER TABLE "incidents" ADD COLUMN "acted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "incidents" ADD COLUMN "escalated_at" timestamp with time zone;--> statement-breakpoint
-- Everyone assigned before this came from "Acknowledge" (taking it yourself),
-- which counts as acting: don't escalate them now.
UPDATE "incidents" SET "acted_at" = "assigned_at" WHERE "status" = 'assigned';
