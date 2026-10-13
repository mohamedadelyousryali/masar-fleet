# Monitoring (Live map, Vehicles, Drivers)

Decided by the product owner (the PM/UX pass, October 2026). Built on branch `ux/monitoring`. Overview is out of scope for this pass.

## What it is & why

Monitoring is where the office sees the fleet as it is: where each truck is now (Live map), what each truck costs and needs (Vehicles), and how each driver is doing (Drivers). It mostly reads. The work itself happens in Incidents, Shipments, Maintenance, Fuel and Compliance, so every screen here answers **"what's going on?"** and then sends the user to the place where they act.

| Role | Live map | Vehicles | Drivers |
|---|---|---|---|
| Ops Manager, Admin | ✓ | ✓ | ✓ |
| Dispatcher | ✓ | view | view |
| Maintenance | — | ✓ | — |
| Finance | — | view | — |

A link to a module the user can't open is not shown (e.g. a dispatcher sees no fuel-check link).

## Page: Live map (`/map`)

1. **Filters**: branch, and the movement chips (Moving · Idle · Stopped · Offline, each with a count; they double as the legend). **Map / List** toggle. **New**: the filters and the view are kept in the URL (`?branch=…&movement=…&view=list`), so a refresh or a shared link opens the same view.
2. **Map**: positions refresh every 4 s (paused while the tab is hidden).
3. **Side panel** (click a truck):
   - Plate, make and model.
   - Movement badge and what it's doing ("On the way to …"). One status badge only: movement. Availability (In maintenance / Blocked / Out of service) shows as its own labeled row, and only when it is not Active, so two statuses never sit side by side (changes D6).
   - Offline warning when the tracker is silent.
   - Driver, speed, fuel, last update.
   - **New** · **Open incident**: "INC-1042 · {type}" when the truck has an active incident, linking to it.
   - **New** · quick links: **Open profile** (main button) and **Message driver** (when there is a driver and the user can open Messages).
4. **List** view: same filters, one row per truck.

## Page: Vehicles (`/vehicles`)

The list is unchanged: search (plate, make, driver), filters (status, branch, documents), paged.

## Page: Vehicle profile (`/vehicles/[id]`)

Header (plate, availability + movement badges), the compliance banner, then tabs. The three tabs that said "Coming in phase N" are now real (**new**):

- **Fuel**, last 30 days:
  - Numbers: fill-ups, litres, SAR, average L/100 km (from the odometer between the first and last fill-up; "—" with fewer than two).
  - Table: date and time, driver, station, litres, SAR, odometer. A fill-up that was checked shows its fuel check ("Check · {verdict}" or "Check · waiting"), linking to `/fuel/[id]`.
  - Link: "All fuel" → `/fuel`.
- **Maintenance**:
  - Open reports from drivers (not yet in a work order), with **Open work order** → `/maintenance/new?vehicle=…`.
  - Work orders, newest first: number, title, workshop, status, cost, opened / closed date → `/maintenance/[id]`.
  - Empty: "No work orders for this vehicle yet."
- **Costs**, last 30 days:
  - Fuel SAR, maintenance SAR (work orders closed in the window), total, and cost per km (when the km driven is known).
  - Note: "Fleet-wide costs and downloads are in Reports." with a link (only for roles with Reports).

## Page: Drivers (`/drivers`)

**New**: the same list shell as Vehicles.
- Search: name (Arabic or English), phone, plate.
- Filters: status, branch, documents (Expired / Expiring / Valid).
- Paged. Still sorted lowest score first ("who do I coach this week?").

## Page: Driver profile (`/drivers/[id]`)

Unchanged scorecard, incidents and late trips. **New**: a **Documents** card (licence, Iqama, health card…): type, number, expiry (Gregorian and Hijri), status, and **Renew** → the document in Compliance when it isn't valid and the user can see it.

## Flow 1 · Something is wrong with a truck on the road

1. Live map → the Offline chip (or a truck that looks wrong) → click it.
2. The panel says what it's doing, whether it's blocked, and any open incident.
3. Incident open → go to it (↗ Incidents). No incident but the driver needs a call → **Message driver** (↗ Messages).

## Flow 2 · "Why is this truck so expensive?"

1. Vehicles → search the plate → profile → **Costs**: fuel vs maintenance for 30 days, cost per km.
2. Fuel is high → **Fuel** tab: L/100 km and any checked fill-ups → the fuel check (↗ Fuel).
3. Maintenance is high → **Maintenance** tab → the work orders (↗ Maintenance).

## Flow 3 · Coach a driver

1. Drivers → filter by branch → lowest score is on top.
2. Profile → the scorecard tells what cost points; Documents shows anything expiring → Renew (↗ Compliance).
3. **Message** to talk to them.

## Decisions

- Monitoring never changes data. It links to the module that does.
- The map filters live in the URL; the selected truck doesn't (it moves and may leave the filter).
- The side panel's open incident is read when the page loads, not every 4 s; a refresh updates it.
- The vehicle tabs use a fixed 30-day window. Other ranges and downloads are Reports' job.
- L/100 km is an estimate from fill-up odometers. It is shown only with two fill-ups or more.
