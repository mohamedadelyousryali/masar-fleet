# Shipments

Decided by the product owner (not yet drawn on the FigJam board). Replaces the old **Dispatch** and **Trips** pages: they are merged into one module, **Shipments**.

## What it is & why

The goal of the module: **every shipment today has a vehicle and a driver.**

The morning plan is made by the system. People only handle what falls out of it: an order that came in after the plan, the stops of a vehicle that went down, or a delivery that failed. The Dispatcher starts from the **shipment**; the system suggests which vehicle's **route** can take it; the Dispatcher confirms.

## Model

| Term | Meaning |
|---|---|
| Shipment | The customer's order: pickup place, drop-off place, delivery window, weight, cargo, recipient contact, optional customer reference / waybill. Numbered **SH-####**. |
| Route | One vehicle + its driver + one day: an ordered list of stops. |
| Stop | One place on a route. A shipment is two stops: its **pickup** and then its **drop-off**. |

- A shipment is on at most one route. A route has 1..N shipments (a full truckload is a route with one shipment).
- The pickup defaults to the branch depot. The morning plan loads everything at the depot before the vehicle leaves; a shipment added later needs the vehicle to go to its pickup first.
- A shipment keeps its customer's delivery window. A route has no fixed time slots.
- Shipments are never deleted. Cancelling keeps them in the list with the reason.
- A customer ref names one order: two shipments that aren't cancelled can't share it.

Status words in the UI. Each row shows **one** status:

| Status | Means |
|---|---|
| Needs a vehicle | No vehicle yet (a new order). |
| Vehicle went down | No vehicle because its vehicle went down. Red, urgent. |
| Delivery failed | No vehicle because the driver couldn't deliver; the reason is on the shipment page. |
| Assigned | On a route; the driver hasn't confirmed the "new shipment" card yet. |
| Confirmed | The driver confirmed it (or got it in the morning plan). |
| On the way | The driver tapped Start for it. |
| Delivered | Delivered with a photo (proof of delivery). |
| Cancelled | Cancelled by the office, with a reason. |
| Late | Not delivered and its window has closed. Shown instead of Needs a vehicle / Assigned / Confirmed / On the way; Vehicle went down and Delivery failed keep their own status (they say what to do). |

## How a route takes one more shipment (suggestions)

Pure logic in `src/domain/dispatch/route.ts` and `suggest.ts`. Simple and explainable, not a black box.

1. **Hard rules** (never broken): same branch, vehicle active and not blocked (block rules, same check as the server), has a driver who is not on leave, the vehicle hasn't just gone down.
2. For each such vehicle, try every place in its remaining route for the **pickup** and every later place for the **drop-off**. Keep only the options where:
   - every stop that was on time is still on time, and the new drop-off is inside its window;
   - the truck is never over capacity at any point (+ at a pickup, − at a drop-off);
   - the route finishes by 23:00.
3. Pick the option that adds the **least extra driving**, the trip to the pickup included. A vehicle far from the depot pays to come back; one at or returning to the depot scores well. A busy route costs a little more (spread the work).
4. Estimates: straight-line distance × 1.3 for roads, 45 km/h, 25 min at each stop.
5. The reason is written in plain words, for example: "Picks up at the 2nd Industrial City depot on its way back at 13:10 · then Granada Mall by 14:30 · +18 km · 2,500 kg spare".

The server still checks block rules, availability, capacity and driver when assigning, whatever the UI shows.

## Sidebar and landing

- One sidebar item **Shipments** (Operate group), with a badge: shipments today that need a vehicle.
- Dispatcher lands on Shipments with the filter **Needs a vehicle**. Ops Manager and Admin open it on **All**.
- Old links `/dispatch` and `/trips` redirect to `/shipments` (Needs a vehicle / All).

## Shipments page

One table with filters. No tabs, no second level of filters.

**Four stat tiles** (big number, plain label), and they are the filters: **Needs a vehicle** · **Vehicle went down** (red when > 0) · **Late** · **Delivered today** (shown as "31 / 42": delivered of all shipments that day). Clicking a tile selects it (clear selected state); clicking it again clears it and shows all. A small link under the tiles, "28 free vehicles", opens the list of free vehicles (active, not blocked, has a driver, time left today).

**One toolbar row:** search (SH number, customer, customer ref, driver, plate), day (today or the six days before), branch, vehicle, the **Shipments | By vehicle** toggle, **Import** and **New shipment**. Everything is kept in the URL.

**The table**, with a header row, one fact per column:

| SH | Customer | From → To | Window | Weight | Vehicle | Status | Action |
|---|---|---|---|---|---|---|---|

- Vehicle: plate and driver name. On a row that needs a vehicle it shows the **suggested** vehicle (marked as suggested); the reason ("Picks up at … · then … by … · +18 km") shows in a tooltip on hover or keyboard focus.
- Action: **Assign** (to the suggested vehicle) on rows that need a vehicle; **Choose** when no route fits; otherwise a link to the shipment page.
- Alternatives and the manual vehicle picker are only on the shipment page.
- Rows that need a vehicle: urgent first (vehicle went down, then delivery failed, then new), then by the end of the window.

**Inline edit (only without a vehicle):** on a row that needs a vehicle, the window, the weight and the customer ref (a small "+ ref" after the customer) can be edited in place: click, Enter or leaving the cell saves, Escape cancels; a problem shows in the cell. A shipment with a vehicle has no inline edit: it is changed on its page, so the driver gets a change card (Flow 7).

**By vehicle** groups the same filtered shipments under each vehicle in route order (plate, driver, stops, delivered), with "No vehicle yet" first. All routes in one place.

**Import notice:** when rows of your last import weren't imported, a notice above the tiles says "2 rows from the last import weren't imported", with **Fix them** and **Delete rows** (asks first). It has no close button: it goes away only when the rows are imported or deleted.

## Shipment page

Opened from any row (`/shipments/[id]`).

- **Details:** from, to (and address note), window, weight, cargo, recipient name and phone, customer ref, branch.
- **Vehicle and driver:** plate, driver, stop X of Y, ETA, link to the vehicle's route. Without a vehicle: the best route + **Assign**, other options and the manual picker.
- **What the driver reported** about this shipment (a failed delivery and its reason, messages linked to it).
- **History:** created, assigned / moved, edited, vehicle went down, started, delivered, delivery failed, cancelled; who and when.
- **Actions** (only here): Assign / **Change vehicle**, **Edit** (time, address, cargo, contact), **Cancel** with a reason.

## Flows

### Flow 1: Handle a shipment that needs a vehicle

1. Shipments → **Needs a vehicle** (Dispatcher's landing). (start)
2. Read the top row: urgent ones first.
3. Decision: is the suggested route fine?
   - **Yes** → **Assign** (the suggested vehicle; the reason is in the tooltip). Status **Assigned**; the driver gets a "new shipment" card, and confirming it makes it **Confirmed**. A driver who lost it gets a "moved" card. The history records it. If it came from an incident, the incident timeline does too. (end)
   - **No** → open the shipment page → another route's **Assign**, or pick a vehicle by hand.
     - The server refuses a blocked or unavailable vehicle, over capacity or no driver, and says why. (end)

### Flow 2: New shipment

1. Shipments → **New shipment**. (start)
2. Customer, customer ref (optional), branch, pickup (default: branch depot), drop-off, address note, day and window, weight, cargo, recipient.
3. **Create shipment** → the shipment page opens; it is under **Needs a vehicle** with suggested routes. Continue with Flow 1. (end)

### Flow 3: Nobody can take it

1. A shipment shows "No route can take it in its window". (start)
2. Decision:
   - **Pick a vehicle anyway** (row action **Choose** → shipment page → manual picker): the stop goes where it adds the least driving; it may be late. (end)
   - **Change the shipment** (Edit → a later window): suggestions are recalculated. (end)
   - **Cancel** with a reason (e.g. the customer agreed to tomorrow). (end)

### Flow 4: Delivery failed

1. Driver app → **Couldn't deliver** → reason (customer closed, refused, wrong address, couldn't reach it). (start)
2. The shipment leaves the route and is back under **Needs a vehicle** with a **Delivery failed** badge and the driver's reason on the shipment page.
3. Decision:
   - **Try again** → Flow 1 (same or another vehicle). (end)
   - **Give up** → Cancel with a reason. (end)

### Flow 5: A vehicle goes down (system)

1. The vehicle is checked in at the workshop, blocked by the rules, or a person sends its shipments for cover from an incident. (start)
2. Its shipments not yet delivered go back to **Needs a vehicle**, marked **Vehicle went down** (red), first in the list. Continue with Flow 1. (end)

### Flow 6: Import shipments from a CSV

1. Shipments → **Import**. (start) A small **Download template** link sits at the top right: the columns `branch, customer, customer_ref, pickup, dropoff, date, from, to, weight_kg, cargo, recipient_name, recipient_phone, address_note` and two example rows.
2. **Drop the CSV** on the large drop zone (or click to browse). Comma or semicolon; quotes allowed. The zone collapses to the file name with **Replace**.
3. Columns match themselves by header name (English or Arabic, common variants like "Destination", "Waybill", "الوجهة").
   - **All matched, none ambiguous** → one line "All 9 columns matched · Show"; nothing to do.
   - **A required column has no match, or a field could be two columns** (e.g. "Date" and "Delivery date") → "Match these columns" shows only those fields.
4. Every row is checked:
   - required fields present (branch, customer, drop-off, date, from, to, weight);
   - branch known (id or name); pickup (empty = branch depot) and drop-off are places of that branch, and not the same place;
   - date `YYYY-MM-DD` (or `DD/MM/YYYY`), times `HH:MM` Riyadh; the window ends after it starts and is not over yet;
   - weight a number of kg above 0; phone a Saudi mobile when given;
   - customer ref not used by another open shipment, nor by an earlier row in the file.
5. The review shows "38 rows ready" and, under it, **only the rows with problems**, each with its reason and editable cells; a fixed row is checked again as you type and leaves the list.
6. **Import 38**, with "2 rows still have problems and won't be imported" under it. The server checks every row again with fresh data, creates the ready ones (history: "imported") and keeps the rest, saved on the server for the person who imported.
7. Summary: "38 imported · 2 not imported".
   - **Fix them now** → back to just those rows (step 5). (continue)
   - **Download as CSV** → the rows not imported, with a "problem" column. (end)
   - **Leave** → Shipments shows "2 rows from the last import weren't imported" (Fix them / Delete rows) until they are imported or deleted. (end)
8. The imported shipments are under **Needs a vehicle** with a suggested vehicle. Continue with Flow 1. (end)

Parsing and checks are pure (`src/domain/dispatch/import.ts`); the same code runs in the browser and on the server.

### Flow 7: Quick fix in the list

1. Shipments → a row under **Needs a vehicle**. (start)
2. Click its window, weight or customer ref → edit in place.
3. Enter / leave the field.
   - **Valid** → saved; the suggestions are recalculated. History: "changed the time / cargo / customer ref". (end)
   - **Invalid** (window over or reversed, weight ≤ 0, customer ref already used) → the message shows under the row; nothing is saved. (end)
   - **It got a vehicle meanwhile** → refused: "edit it on its page" (Flow 1 → shipment page → Edit, which sends the driver a change card). (end)

## Decisions

- One module, one list: no separate board, queue or trips table.
- Blocked or unavailable vehicles never appear in suggestions or in the manual picker; the server checks again.
- A shipment's pickup is part of its route (pickup before drop-off), so the detour to collect it is part of the cost.
- Editing a shipment that has a driver sends them a change card; cancelling one does too.
- Cancel needs a reason; shipments are never deleted.
- One status per row; the list is a real table, details live on the shipment page.
- The four tiles are the only quick filters.
- Import: no Skip; a row with problems is fixed or left behind (saved, with a notice) and can be deleted on purpose.
- Inline editing only for shipments without a vehicle; once a driver has it, changes go through the shipment page and a change card.
- Import accepts known places only (by name or id); free addresses can't be placed on a route without coordinates, so they go in the address note.
- Customer names typed in the form are shown as typed in both languages.
