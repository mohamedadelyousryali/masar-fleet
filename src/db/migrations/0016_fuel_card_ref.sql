ALTER TABLE "fuel_transactions" ADD COLUMN "card_ref" text;--> statement-breakpoint
CREATE UNIQUE INDEX "fuel_transactions_card_ref_idx" ON "fuel_transactions" USING btree ("card_ref");