# Maintenance cycle: build spec

How [maintenance-cycle.md](maintenance-cycle.md) maps onto the code. The work is split into tasks; each task owns the files listed for it.

## Statuses (existing enum, new meaning)

| Status | Stage (board) | Meaning | Who moves it on |
|---|---|---|---|
| open | needs_workshop | Needs booking | Maintenance books workshop + day → `assigned` |
| assigned | waiting_checkin | Waiting for vehicle; driver has a **drop-off task** | Driver taps **Arrived** (or office records it). Fault → `in_progress`; preventive → `repairing` (no quote). Driver taps **Can't make it** → back to `open` |
| in_progress | diagnosis | At workshop: diagnosis, quote, approval | Approved quote → `repairing` |
| repairing / waiting_parts | repairing | Repairing | Maintenance enters final cost + invoice no → `completed` |
| completed | to_close (label "Ready for pickup") | Driver has a **pickup task** | Driver taps **Collected** (odometer, is it OK?) or office records it → `closed` |
| closed / cancelled | history | | |

Rules that change:
- `assigned → repairing` is allowed for `kind = "preventive"` only (sets `startedAt`).
- The final cost (parts + labour) and the overrun check move from **close** to **complete**. `completed` needs a cost; `closed` needs only that no approval is pending.
- Closing by pickup puts the vehicle back to `active` (already in `vehicleStatusFor`), stores the pickup odometer (and raises `vehicles.odometerKm` if higher), and resolves the order's issues.
- Pickup "not OK" → a new issue (source `driver`, the order's `system` as category when it maps, else `other`) on the same vehicle, description includes the WO number, and a `wo_not_ok` notification.

## DB (migration `0023_maintenance_cycle.sql`)

`workshops` adds: `phone text`, `whatsapp text`, `address text`, `lat real`, `lng real`, `brands text[]`, `dealer boolean not null default false`.

`work_orders` adds:
- `invoice_no text`: the workshop's invoice / job card number.
- `quoted_at timestamptz`: when the quote was entered.
- `repair_started_at timestamptz`: first move to `repairing`.
- `arrived_by text`: `"driver"` or `"office"`.
- `collected_by text`: `"driver"` or `"office"`.
- `pickup_odometer_km integer`.
- `pickup_ok boolean`.
- `pickup_note text`.

`notifications`: `incident_id` is already nullable. Add `work_order_id text` (nullable). The bell shows a work-order row as `WO-<number> · <plate>` and links to `/maintenance/<id>`.

## Notifications (kind → who)

| kind | Who |
|---|---|
| `wo_arrived` | WO owner + all `maintenance` users |
| `wo_declined` (driver can't make it) | same |
| `wo_late` (booked day passed, still `assigned`) | same, raised by the existing engine tick if one exists, else on page load of the board (idempotent: once per order) |
| `wo_quote_pending` | `ops_manager` or `finance` by `quoteLevel` |
| `wo_quote_decided` | WO owner |
| `wo_collected` | WO owner + `maintenance` |
| `wo_not_ok` | WO owner + `maintenance`, push |

The helper is `notifyWorkOrder(workOrderId, kind, data?)` in `src/server/notifications.ts`. It respects each user's notifyPush / notifyInApp.

## Driver

The driver for a vehicle is `currentDriverOf(vehicleId)` (driverAssignments with no endedAt). The driver home shows a **Maintenance task** card when that vehicle has an order in `assigned` (drop-off) or `completed` (pickup). The card shows:
- workshop name, day, phone (tel: link), and a map link (`https://maps.google.com/?q=lat,lng`, or the address);
- drop-off: **Arrived at the workshop**, **Can't make it** (with a short reason);
- pickup: **Collected the vehicle**, with the odometer (required, at least the vehicle's current one) and "Is the vehicle OK?" yes/no (no → note required).

Driver languages: ar, en, ur, hi, bn (`src/i18n/driver-dictionary.ts`).

## Tasks

1. **Core** (domain, DB, server). Owns:
   - `src/db/schema.ts`, `src/db/migrations/*`, `src/db/seed*.ts`;
   - `src/domain/maintenance/work-order.ts` (+ its tests);
   - `src/server/operations.ts`, `src/server/notifications.ts`;
   - new `src/server/driver-maintenance.ts` with the driver actions;
   - `src/db/queries/ops.ts` (`getDriverHome` gains `maintenanceTask`).
2. **Driver UI.** Owns the `src/app/[lang]/driver/**` home card, new components under `src/components/driver/`, and `src/i18n/driver-dictionary.ts`.
3. **Office UI.** Owns:
   - the board, panel and WO page components (`src/components/maintenance/*`, `src/app/[lang]/(office)/maintenance/[id]`);
   - the complete sheet (parts, labour, invoice no) and the "Record arrival" / "Record pickup" office buttons;
   - the bell for WO rows (`src/app/[lang]/(office)/layout.tsx`, `notification-bell`);
   - `src/i18n/maintenance-dictionary.ts` keys under `flow`, `wo`, `board`.
4. **Workshops.** Owns:
   - the Settings → Workshops page (list, add, edit: name ar/en, branch, internal, phone, WhatsApp, address, lat/lng, brands, dealer);
   - its server actions;
   - the workshop suggestion in the new-WO / booking form (same branch first, dealer first when the vehicle make is in the dealer's brands);
   - the `workshops` keys in the dictionaries.
5. **Reports.** Owns `src/db/queries/reports.ts` / `report-data.ts` additions and the reports UI:
   - workshop costs per month with invoice numbers + Excel export;
   - downtime by stage (created → booked → arrived → quoted → approved → repair started → completed → closed);
   - workshop performance: turnaround, on-time vs ETA, quote vs final, comeback rate (same vehicle + same system within 30 days of close).

## Status (2026-10-11, branch `maintenance-tables`)

Done: all five tasks above (core + migration 0023, driver card, office cycle UI and bell, workshops settings and suggestion, workshops report tab), plus the board flow v2, the in-place side panel on the board and the schedule, the period filter and pinned columns on the tables, the fault-only new-WO form with the note composer.

Left:
- Apply migration `0023_maintenance_cycle.sql` to Supabase (production DB).
- Merge `maintenance-tables` into `main`.
- File storage for attachments (only the count is kept today).
- The in-place panel on the vehicle page, incidents and the bell (they open the full WO page).
- The full WO page should mirror the panel's layout.
- About 20 native `<select>` elements left to move to `SelectMenu`.
