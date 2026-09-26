# P6 notes: reports, preventive maintenance, driver scores, settings

Goal of the phase: "I can prove to the owner that the fleet is getting cheaper to run."
Exit criteria: a cost per km report and an MTTR trend. Both are on `/reports`.

## What was built

**Reports (`/reports`)**
- KPIs: cost per km, total spend, distance, MTTR, on-time %, utilization.
- Cost per km and MTTR show a trend chip: second half of the period vs the first half.
  Green with a down arrow means cheaper or faster.
- Charts (shadcn chart = Recharts): cost per km by week (fuel + maintenance, stacked),
  MTTR by week, fuel L/100 km, fuel anomalies per week, utilization (productive / idle / down).
- "Where the money goes": fuel vs scheduled services vs unplanned repairs.
- "Top cost drivers": vehicles compared with the average of their own type
  (a heavy truck always costs more per km than a van, so raw ranking is useless).
- Per-vehicle table and two CSV exports (built in the browser from what is on screen).
- Filters (4/8/12 weeks, custom dates, branch) live in the URL, so a report can be shared.
- "How these numbers are calculated" explains every formula.

**Preventive maintenance**
- Service templates per vehicle type: oil, tires, brakes (km or days, whichever first) and
  AC/coolant/battery (every 180 days, marked summer-critical).
- "Service due" card on Maintenance (overdue first) and a full schedule page
  (`/maintenance/schedule`, filters by branch, vehicle, state).
- One click creates a normal work order (the P3 flow: branch workshop, driver told to go).
- The rules engine checks schedules once an hour and raises a "service overdue" alert.

**Driver scores**
- Score out of 100 from five parts: driving behaviour 30, on-time 30, fuel 20, idling 10, safety 10.
- Each lost point has a written reason ("3 late of 40 trips"), and the scorecard page
  (`/drivers/[id]`) lists the late trips and incidents behind it.
- Drivers list is sorted lowest score first ("who do I coach this week?") with a trend arrow
  vs the previous 30 days.

**Settings (`/settings`)**
- Alert thresholds the engine really uses: idle minutes, fuel over-baseline %, fill-up distance,
  service "due soon" km and days. Admin can edit; everyone else sees them read-only.
- Company facts (SAR, 15% VAT, Asia/Riyadh, Sun–Thu week), language switch, routing and
  escalation table, branches, users, and the roles matrix from Features.md.

## Key decisions and why

1. **No schema change.** Everything is computed from existing tables.
   - Thresholds are stored in `system_state` (already a key/value table).
   - "Last service" = the latest completed work order whose title is the service title.
     The one-click button always uses that title, so the work order *is* the service record.
   - Odometer at a past date comes from fuel fill-ups (they record the odometer).
2. **Maintenance-due is an issue, not an incident.** Nothing is broken yet; it's planned work.
   Putting it in the maintenance supervisor's issues list avoids alert fatigue in everyone's
   "needs attention" feed, and the existing flow already links issue → work order → resolved.
   (It also avoided adding a new alert type to the enum, which would need a migration.)
3. **All math in pure functions** (`src/domain/reports`, `domain/drivers/score.ts`,
   `domain/maintenance/preventive.ts`). Queries only load rows. Easy to test and to explain.
4. **Explainable over clever.** Driver score is points you can count, not a model.
5. **History in the seed.** Reports need weeks of data, so `seed-history.ts` adds 12 weeks
   (fuel, work orders, trips, incidents) on top of the base seed with its own random stream,
   so nothing in the existing demo changes. The story it tells (simulated): waste, repairs
   and MTTR go down after Masar goes live.
6. **Trips are archived, not deleted,** when a new day starts: yesterday's plan becomes
   history the reports can read.
7. **RTL charts.** Recharts draws left-to-right, so in Arabic the x-axis is reversed and the
   value axis moves to the right. Numbers and SAR use `Intl` with `ar-SA` (Arabic digits).
8. **Colors**: charts use a categorical palette (blue, orange, gray); status colors stay
   reserved for status. Every chart with 2+ series has a legend.
9. **Separate files to avoid merge pain** with the parallel P5 branch: P6 copy lives in
   `src/i18n/insights-dictionary.ts`, actions in `src/server/planning-actions.ts`.

## Things I learned

- Next 16 error boundaries get `retry` (not `reset`).
- Next dev runs helper processes (jest-worker) that import page modules. With a
  single-process database like PGlite, a module that connects at import time gets opened
  twice and the local database breaks. Fix: detect the helper and don't connect there.
- Cookies are shared across ports on `localhost`, so two apps on 3100/3101/3102 log each
  other out.
