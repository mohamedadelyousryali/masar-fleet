# Fuel

Decided by the product owner (not yet drawn on the FigJam board).

## What it is & why

The goal of the module: **every litre the fleet pays for went into the right truck, and was used for driving.**

Fill-ups come from the fuel-card company. The system checks each one and only shows people the few that look wrong. The Ops Manager looks at the evidence and gives a **verdict**; the verdict decides what happens next. Finance does not work in Fuel; it reads the results in Reports.

## Model

| Term | Meaning |
|---|---|
| Fill-up | One fuel-card transaction: vehicle, driver, time, litres, amount (SAR), VAT, fuel type, station and its location, odometer. Where the tracker says the truck was at that moment is stored with it. |
| Driver-logged fill | A fill-up without a card (cash, or a card the company can't export), logged by the driver in the app by scanning the receipt's QR (Flow 5). The phone's position stands for the station. Phone GPS is asked for, not required: a fill without GPS keeps its location unchecked (the check page says so). |
| Check | One fill-up (or a run of fill-ups) that a rule flagged. It holds the evidence and, once decided, the verdict. Opened by hand-off from a Fuel anomaly incident. |
| Verdict | What the Ops Manager decided the check was. One of five (below). |

The rules (`src/domain/fuel/anomaly.ts`, thresholds in Settings → Alert rules):

| Rule | Flags when | The wrong number shown |
|---|---|---|
| More than the tank | Litres > the tank size (dual tanks counted) | "410 L into a 300 L tank" |
| Not at the station | Truck was more than 800 m from the station. No GPS at that minute leaves it unchecked, never a pass. | "Truck was 6.2 km away" |
| More than normal | Last 3 fills use more than 25% over this truck's own normal (rolling, full-to-full) | "41 L/100 km, normal 31 (+32%)" |
| Wrong fuel | Diesel into a petrol vehicle or petrol into a diesel one (91 for 95 is the driver's choice, not flagged) | "95 into a Diesel vehicle" |
| Filled again soon | A second fill within 3 h of the last | "40 min after the last fill (380 L together)" |

Retired: *Price above pump* (Saudi pump prices are fixed, so a gap is an export typo, not fraud) and *Odometer went back* (a tracker or entry fault; it belongs on the tracker, not on the fill).

Verdicts and what each one does:

| Verdict | Means | What happens |
|---|---|---|
| Fraud | Fuel didn't go into this truck. | Recorded on the **driver** (flag + count of fraud verdicts), shown on the driver page and in Reports. Nothing else in the system. The check closes. |
| Mechanical | The truck burns too much (leak, injector, tires). | A **work order** is prepared: vehicle, type "Fuel system", the check as evidence. One click confirms it. The check links to the work order. |
| Behavior | The driver idles or drives hard. | A **warning message** goes to the driver by itself, in the driver's language, and shows in Messages. The check closes. |
| Data error | The card company or the tracker sent a wrong number. | The check closes. No one is blamed. |
| OK | Nothing wrong after all. | The check closes. |

- The system **suggests** a verdict from the evidence; it never decides alone.
- **Fraud needs the driver heard first**: the check page has "Ask the driver" (a message in the app); the answer is shown on the check. Fraud also needs a note.
- A verdict can be **revised within 30 days**, with a note. The driver's count and Reports update. After 30 days it is read-only.
- VAT counts as recoverable only when a valid tax invoice exists.

## Sidebar and landing

- One sidebar item **Fuel** (Operate group), with a badge: checks waiting for a verdict.
- Ops Manager and Admin see it. Finance doesn't (Reports only).

## Fuel page

One table (`DataTable`), no tabs. A check is a fill-up with a status, so both live in the same list.

- **Rows**: fill-ups in the period, plus older fills whose check still waits. Waiting checks first (oldest first), then newest fill first.
- **Columns**: date, vehicle, driver, station, litres, SAR, rule badges, status: "Waiting for driver's reply" (the office wrote last), "Needs attention" (flagged, open), "Reviewed" (flagged, closed), else a dash. Only flagged rows are clickable; they open the side panel.
- **Cards** above the table, for the period, each with an "i" that says how it is worked out: fuel spend (litres under it), fuel cost per km (from the odometer; per vehicle the first fill is left out), average spend per vehicle, vehicles burning too much (worth a maintenance check).
- **Trends** button in the header opens Reports → Fuel.
- **Filters**: period and a **Needs attention** toggle with its count; the Reason column says why a fill is flagged. No vehicle filter: search finds a plate, a driver, a station or a check no.
- Action: **Import fill-ups**.

### Side panel

Opens beside the table (full screen on a phone); the URL carries it (`?fill=<id>`, `&view=chat` for the chat), so it survives a reload and can be shared.

- **Header**: plate, driver, date and time, litres, SAR, station.
- **Why it's flagged**: one sentence per rule, the status, the driver's reply if any, and a link to the check.
- **Actions**:
  - **Contact driver**: opens the chat in the panel. The first message is drafted from the rule; sent unchanged it goes as the template, translated into the driver's language (a preview shows what they read); edited, it goes as written. "Open in Messages" leads to the full thread.
  - **Open maintenance order**: title prefilled from the rule; closes the incident.
  - **Not a problem**: a reason and an optional note; closes the incident.
  - **Note**: saved on the incident, listed in the panel.
- **Record**: this vehicle's fills in the period, cost per km against its usual, the current fill highlighted, with an Excel export.
- On the Messages page, a message about a fill carries a tag "About the {date} fill" that opens this panel.

## Check page

One screen, everything needed for the verdict:

1. **What looked wrong**: the rule and its wrong number, big.
2. **Evidence**:
   - Map: station pin and truck pin at that minute, with the distance. No GPS → the station alone, with a hint.
   - The fill-up: litres, SAR, VAT, fuel type, station, odometer; tank size next to litres; "receipt photo" on a driver-logged fill.
   - Recent consumption: the last fill-ups of this truck, L/100 km against its normal.
   - The driver and the shipment(s) on the route at that time.
   - The driver's past fraud verdicts, if any.
   - The driver's answer, if they were asked.
3. **Verdict**: the suggested one is marked. Five choices with a one-line hint each, a note, **Save verdict**. Under each choice, what will happen ("Prepares a work order", "Sends the driver a warning").
4. Links: the incident it came from; after the verdict, the work order / message it made.

## Flows

### Flow 1: Import fill-ups from the card company

1. Fuel → **Import fill-ups**.
2. Upload the card company's CSV. Same wizard as shipments import: upload → match columns → check rows → import.
   - Rows that can't be matched to a vehicle (unknown plate / card) are listed; fix or skip them.
   - A fill-up already imported (same card transaction) is skipped, not doubled.
   - Columns matched by hand are remembered on that browser for that file layout (by header names), so the next file from the same card company matches itself.
3. Import. The rules run on each new fill-up.
4. Each flagged fill-up raises a **Fuel anomaly** alert → incident (Low, Ops Manager). Continues in Flow 2.

### Flow 2: From incident to check (system + Ops Manager)

1. Incident "Fuel anomaly" lands with the Ops Manager.
2. Ops Manager reads it and hands it off: **Open fuel check** (suggested next step, one click).
   - False alarm → closes the incident there (Incidents flow), no check.
3. The check is created, the incident closes, both link to each other. Continues in Flow 3.

### Flow 3: Give a verdict

1. Fuel → a Waiting row → open the check.
2. Read the evidence.
3. Looks like fraud? → **Ask the driver** (message in the app) → wait for the answer on the check.
4. Pick a verdict (the suggested one is marked), add a note, **Save verdict**.
   - **Fraud** → driver heard + note required → saved on the driver; check closes. Shows in Reports.
   - **Mechanical** → a work order is prepared → **Confirm work order** (one click) → check links to it. Continues in the Maintenance flow (dashed).
   - **Behavior** → warning sent to the driver in their language → check closes. Message visible in Messages.
   - **Data error** → check closes. When the wrong number is ours, fix it here: the tank size (More than the tank) and/or "move the station to where the truck was" (Not at the station, GPS only). Both are logged on the timeline.
   - **OK** → check closes.
5. Back to the list; the badge goes down.
6. Changed your mind within 30 days → open the check → **Revise verdict** with a note. Undoes nothing already sent (a message stays sent, a confirmed work order stays); the driver count and Reports follow the new verdict.

### Flow 4: Finance reads the results

1. Reports → Fuel: litres and SAR per vehicle / driver / month, number of checks by verdict, drivers with fraud verdicts.
2. No action in Fuel; questions go to the Ops Manager.

### Flow 5: The driver logs a fill-up

1. Driver app → Today → vehicle card → **Fuel**.
2. The camera opens on its own. The driver points it at the receipt; the ZATCA QR is read and the same frame is kept as the receipt photo. Nothing to type.
3. Summary: station, paid, time, "≈ 52 L". Send.
4. From the QR: station name, seller VAT number, time, total, VAT. Litres = total ÷ pump price for the vehicle's fuel. Fuel and odometer come from the vehicle and tracker. The phone's position is the station; the tracker's at the receipt time is the truck. The same rules run; a flagged fill raises a Fuel anomaly alert as in Flow 1.
5. Refused: a QR that isn't a tax invoice, a receipt older than 2 hours (or in the future), and a receipt already sent (seller VAT + time + total).
6. QR won't read (a torn receipt): "Send the photo only". It raises a Fuel anomaly alert "Read the amount from the photo" for the office.

## Decisions

- Fill-ups come in by CSV from the fuel-card company, through the same import wizard as shipments. No live card API for now.
- Fraud is recorded on the driver and shown in Reports. The system does not block the driver or the card; that's a people decision outside the system.
- Mechanical prepares a work order that is confirmed with one click. Until the Maintenance section is reviewed, only the link is built.
- Behavior sends the driver a warning automatically, in the driver's language.
- The old Fraud behaviour (reassign to Ops Manager) is removed: anomalies already go to Ops from the start.
- The Fuel controller role is gone; the Ops Manager decides checks.
- Kept from the earlier board review: the system only suggests; hear the driver before fraud; revise within 30 days; driver-logged fills come from the receipt's QR, so there's no manual amount (photo-only goes to the office); phone GPS shown when missing, not blocking; no VAT recovery without a tax invoice; anomalies are Low (1 business day).
- Replaced: the "driver case" flow (warnings logged in Masar, HR) and the rule "2 fraud or behavior verdicts in 90 days → Driver review + suggest suspending the fuel card". Fraud is now only recorded on the driver and shown in Reports. Masar never calculates salary deductions.

- Where an imported fill-up's station is: a station already known by name gives its location; otherwise the file's `station_lat` / `station_lng` columns. Without either, the row is listed as "Unknown station" in the import's check step, to fix or skip. A per-provider station list can replace this later without changing the flow.
