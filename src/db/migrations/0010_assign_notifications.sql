-- Assign an incident (docs/ux/incidents.md, Flow 4): the new assignee is
-- notified. The notifications table comes from 0008 (one table for every
-- incident flow); the bell also needs to say who assigned it ({ by }).
ALTER TABLE "notifications" ADD COLUMN "data" jsonb DEFAULT '{}'::jsonb NOT NULL;
