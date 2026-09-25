CREATE INDEX "alerts_vehicle_idx" ON "alerts" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "documents_vehicle_idx" ON "documents" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "documents_driver_idx" ON "documents" USING btree ("driver_id");--> statement-breakpoint
CREATE INDEX "fuel_investigations_incident_idx" ON "fuel_investigations" USING btree ("incident_id");--> statement-breakpoint
CREATE INDEX "fuel_transactions_vehicle_idx" ON "fuel_transactions" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "incident_events_incident_idx" ON "incident_events" USING btree ("incident_id");--> statement-breakpoint
CREATE INDEX "incidents_vehicle_idx" ON "incidents" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "issues_vehicle_idx" ON "issues" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "messages_driver_idx" ON "messages" USING btree ("driver_id");--> statement-breakpoint
CREATE INDEX "trips_vehicle_idx" ON "trips" USING btree ("vehicle_id");--> statement-breakpoint
CREATE INDEX "trips_driver_idx" ON "trips" USING btree ("driver_id");--> statement-breakpoint
CREATE INDEX "work_orders_vehicle_idx" ON "work_orders" USING btree ("vehicle_id");