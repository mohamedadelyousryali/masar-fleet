ALTER TYPE "public"."alert_type" ADD VALUE 'document_expired';--> statement-breakpoint
ALTER TYPE "public"."alert_type" ADD VALUE 'wasl_not_transmitting';--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "renewal_started_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "renewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "previous_expires_at" date;