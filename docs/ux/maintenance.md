# Maintenance

Maintenance keeps trucks on the road. Every problem ends in a **work order**: one repair on one vehicle, from booking to collection.

## Who uses it

| Who | What they do |
|---|---|
| Maintenance | Home page. Turns reports into work orders, books workshops, enters quotes and the final cost. |
| Ops Manager, Admin | Same as Maintenance. Ops approves quotes above the first limit. |
| Finance | View only, plus Approve / Refuse on quotes above the second limit. Uses cost reports and Excel. |
| Driver (app) | Takes the truck to the workshop and collects it, one button each. |
| Workshop | No account. The office records what it sends (quote, invoice) with a photo. |

## Words

| Word | Meaning |
|---|---|
| Report | One problem on a vehicle (driver report, alert, due service, accident). Not work by itself. |
| Work order (WO-2001) | The repair. One vehicle, one workshop, one cost. Can hold several reports. |
| Downtime | From the truck arriving at the workshop to it being collected, in hours. |

## Where work comes from

A driver reports a fault, a fuel check finds a mechanical problem, a service falls due, an accident (Najm), or the office opens one by hand.

On the **New reports** card, Maintenance picks one:
- **Open work order**, or **Add to WO-2001** if the vehicle already has an open one.
- **No work needed** (with a short note). A report is never deleted.

## The cycle

| Stage on the board | DB status | What happens | Next step |
|---|---|---|---|
| Needs booking | `open` | Pick the workshop (same branch first, dealer first if under warranty) and the day. | Booked → driver gets a drop-off task |
| Waiting for vehicle | `assigned` | Driver taps **Arrived** (or the office records it). **Can't make it** sends it back to booking. | Repair → diagnosis. Service → repairing |
| At workshop | `in_progress` | Enter the quote (parts + labour + photo). Approval by limit: Maintenance → Ops → Finance. | Approved → repairing |
| Repairing | `repairing`, `waiting_parts` | Set the ready-by date. Past it, the order shows **Late**. | Enter final cost + invoice no. |
| Ready for pickup | `completed` | Driver gets a pickup task. | Driver taps **Collected**: odometer + "Is it OK?" |
| History | `closed`, `cancelled` | Vehicle back to Active, reports closed. A "not OK" opens a new report. | — |

Rules:
- **Cancel** only before the truck arrives, and needs a reason.
- The final cost is needed to complete. If it is much higher than the approved quote, it needs approval again.
- Every step goes into the order's **History** (who, when, why).
- From an accident, a **Najm & insurance** card holds the Najm report no., insurer and claim no.

## New work order by hand

1. Pick the vehicle (search by plate). If it already has an open order, you see a notice with **Open it**.
2. Pick the system (engine, brakes, tires…), then the symptom, then **Can it keep working?** No free typing. Lists: `src/domain/maintenance/faults.ts`.
3. Optional: workshop, note, files (photos, PDF, voice, up to 4 MB each, 20 per order). Files are stored in the database.

Scheduled services are booked from `/maintenance/schedule` (**Book**).

## Workshops (Settings → Workshops)

Each company adds its own: name, branch, internal or external, phone, WhatsApp, location (sent to the driver), brands, authorised dealer. Masar does not pay workshops; it keeps the cost, invoice no. and photo so Finance can pay from its own system.

## Notifications

| When | Who |
|---|---|
| Booked / ready for pickup | Driver (task in the app) |
| Arrived, late, can't make it, collected, "not OK" | Order owner + Maintenance |
| Quote above a limit | Ops Manager or Finance |
| Quote approved or refused | Order owner |

## Reports (Reports → Maintenance)

Cost by vehicle, type and workshop · downtime per stage · workshop turnaround, on-time, quote vs final, comeback rate (same fault within 30 days) · workshop costs per month with invoice numbers, to Excel.

## Open question

Who arranges towing, and is its cost a separate line?
