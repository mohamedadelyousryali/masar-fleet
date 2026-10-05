-- Routes instead of fixed slots: a vehicle's day is its trips ordered by
-- planned arrival (Dispatch, vehicle page).
ALTER TABLE "trips" ADD COLUMN "planned_at" timestamp with time zone;
