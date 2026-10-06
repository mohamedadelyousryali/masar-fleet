-- Shipments: driver confirmation (Assigned → Confirmed) and the rows of a
-- CSV import that still have problems.
CREATE TABLE "import_pending" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"file_name" text NOT NULL,
	"row_number" integer NOT NULL,
	"values" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "import_pending" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "import_pending" ADD CONSTRAINT "import_pending_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "import_pending_user_idx" ON "import_pending" USING btree ("user_id");