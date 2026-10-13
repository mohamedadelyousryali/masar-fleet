CREATE TABLE "document_renewals" (
	"id" text PRIMARY KEY NOT NULL,
	"document_id" text NOT NULL,
	"previous_number" text,
	"new_number" text NOT NULL,
	"previous_expires_at" date,
	"new_expires_at" date NOT NULL,
	"cost_sar" real NOT NULL,
	"file_id" text NOT NULL,
	"by_user_id" text,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "document_renewals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "document_files" ADD COLUMN "sha256" text;--> statement-breakpoint
ALTER TABLE "document_renewals" ADD CONSTRAINT "document_renewals_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_renewals" ADD CONSTRAINT "document_renewals_file_id_document_files_id_fk" FOREIGN KEY ("file_id") REFERENCES "public"."document_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document_renewals" ADD CONSTRAINT "document_renewals_by_user_id_users_id_fk" FOREIGN KEY ("by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "document_renewals_doc_idx" ON "document_renewals" USING btree ("document_id");--> statement-breakpoint
CREATE UNIQUE INDEX "document_files_sha256_idx" ON "document_files" USING btree ("sha256");