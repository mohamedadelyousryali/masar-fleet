ALTER TABLE "notifications" ADD COLUMN "work_order_id" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "invoice_no" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "quoted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "repair_started_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "arrived_by" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "collected_by" text;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "pickup_odometer_km" integer;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "pickup_ok" boolean;--> statement-breakpoint
ALTER TABLE "work_orders" ADD COLUMN "pickup_note" text;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "whatsapp" text;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "address" text;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "lat" real;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "lng" real;--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "brands" text[];--> statement-breakpoint
ALTER TABLE "workshops" ADD COLUMN "dealer" boolean DEFAULT false NOT NULL;