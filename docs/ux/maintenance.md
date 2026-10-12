# Maintenance

Decided by the product owner (the PM/UX pass, October 2026). Built on branch `ux/maintenance`.

## What it is & why

Maintenance keeps trucks on the road. Problems come in from three places: the driver app (a driver reports a fault), incidents handed off by Ops (a fault code, a fuel check found mechanical), and the service plan (a service is due). Each one ends in a **work order**: one repair on one vehicle, from "needs a workshop" to "approved and closed". The vehicle is off the road from check-in to close, and that time is the downtime number Reports shows.

Who uses it:

| Role | What they do here |
|---|---|
| Maintenance | Home page. Turns reports into work orders, sends trucks to workshops, moves the work forward, closes with the cost. |
| Ops Manager, Admin | Same as Maintenance. |
| Finance | View only: the costs. No buttons. |

## Terms

| Term | Meaning |
|---|---|
| Report (problem) | One thing someone noticed on a vehicle: a driver report, a defect from an alert, an overdue service. Not work by itself. |
| Work order (WO-2001) | The repair. One vehicle, one workshop, one cost. Can carry several reports. |
| Stage | Where a work order is: **Needs workshop** (open) · **Waiting check-in** (assigned) · **In workshop** (in progress, waiting parts) · **To approve** (repair done) · **History** (closed, cancelled). |
| Downtime | Check-in to close, in hours. |

## Page: Maintenance (`/maintenance`)

Top to bottom:

1. **Header**: title, **New work order** (needs a vehicle; see Flow 4).
2. **Numbers** (four tiles, each a link to its stage): Needs workshop · In workshop · Waiting for parts · To approve. A tile with zero is quiet; a tile above zero shows the number large.
3. **New reports** card: open reports not yet in a work order, newest first, highest severity first. Each row: plate, what, who reported it, when, severity, photo / voice icons, and two actions:
   - **Open work order** (or **Add to WO-2001** when the vehicle already has an open one).
   - **No work needed** (asks for a short note).
4. **Services due** card (unchanged): overdue first, one click books the service.
5. **Work orders** card: stage chips with counts on top (`?stage=`), default **Active** (every stage but History, ordered by stage then age). Row: plate, title, WO number, workshop, downtime so far, owner, status.

## Flow 1 · A report comes in

1. A driver reports a fault in the app, or Ops hands off an incident, or a service becomes overdue.
2. It appears in **New reports** (dashed: the system adds it).
3. Decision: does the vehicle already have an open work order?
   - **Yes** → **Add to WO-2001**. The report joins it; the work order shows it under "Reports".
   - **No** → **Open work order** → Flow 4 with the vehicle and the report filled in.
   - **Not a real problem** → **No work needed** + note. The report is closed; the note is kept.

## Flow 2 · A work order, start to finish

1. **Needs workshop**: pick a workshop (only this branch's; internal or external is shown) → **Send to workshop**.
   - Message: the driver gets "Go to workshop X" in the app and must acknowledge.
2. **Waiting check-in** → the truck arrives → **Vehicle checked in**.
   - The vehicle goes to "In maintenance". Its remaining shipments go back to Dispatch (dashed: continues in the Shipments flow). The work order says how many and links to them.
3. **In workshop** → optionally **Waiting for parts** ↔ **Parts arrived**.
   - **Workshop quote** (parts + labor) and **Ready by** date can be set from Waiting check-in to Waiting for parts. Past the date the order shows **Late** (page and board card).
   - A quote of **5,000 SAR or more** (Settings → Alert rules → Finance approval) shows **Waiting for Finance**. Finance, Ops or Admin **Approve** or **Refuse** (refuse needs a reason). Changing the quote asks again.
4. **Mark repair complete** with the cost if it's known. Blocked while the quote waits for Finance or was refused.
5. **To approve** → **Approve & close**: how it ended (**Fixed** / **No fault found** / **Done elsewhere**) and the final cost as parts + labor, filled from the quote (0 is allowed for internal work with no parts). Closing puts the vehicle back to Active and closes its reports.
   - Not fixed after all → **Reopen** (back to In workshop).
6. **Cancel** is possible before check-in only, and needs a reason.
7. Opened from an accident: a **Najm & insurance** card holds the Najm report no., insurer and claim no.

Every step is written to the work order's **History** with who and when (and the reason, cost or workshop).

## Flow 3 · A service is due

Unchanged from P6: the Services due card and `/maintenance/schedule`. **Book** opens a work order for that service.

## Flow 4 · New work order by hand

1. **New work order** → pick the vehicle from a dropdown searchable by plate (locked when it came from a report or incident).
2. If the vehicle already has an open work order → a notice "WO-2001 is already open for this vehicle" with **Open it**. Creating a second one is still allowed (two different repairs).
3. A new work order by hand is always a **fault**; a scheduled service is booked from `/maintenance/schedule` (**Book**). No free typing: the title is built from the picks.
   - System chips (engine, transmission, brakes, tires, electrical, AC / cooling, body, other) → symptom chips for that system (each list ends in "Other") → **Can it keep working?** yes / no. "No" means the vehicle is stopped and the order comes first. The lists live in `src/domain/maintenance/faults.ts` and will be shared with driver reports.
4. Workshop (optional, suggested first; with a workshop the order goes straight to Waiting check-in), then one box for the note and attachments (drop, paste or attach: photos, PDF or voice notes, up to 4 MB each; photos are shrunk in the browser first). Files are stored in the database (`work_order_files`), at most 20 per order. The note and files show on the work order (panel and page) under **Note & attachments**, where files can be added or removed later. The note is required when "Other" is picked → **Create work order**.
5. From a report or incident the system, "can it keep working" and the note (fault code or the driver's words) are filled in.

## Decisions

- A report is never deleted. It ends in a work order or as "No work needed" with a note.
- One work order can hold several reports of the same vehicle. A report belongs to at most one work order.
- Cost is required to close, not to complete: external invoices arrive later.
- Cancel needs a reason and is only offered before check-in. After check-in the truck was in the workshop: finish it and close it (cost can be 0).
- History is the audit trail; seeded/older work orders without logged steps show their dates (created, checked in, completed, closed).
- Finance sees the same pages with no buttons, except Approve / Refuse on a quote waiting for them.
