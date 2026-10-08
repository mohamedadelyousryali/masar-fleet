# Engineering decisions

Why the code is built the way it is. What each module does for the user lives in
`docs/ux/`; this file keeps the reasoning behind the implementation.

## Compliance, WASL and block rules

- **One snapshot, many readers.** `complianceSnapshot()` computes who is blocked and why. The engine, dispatch (server check + UI), and every screen read it, so the reason the dispatcher sees is the reason the server used.
- **Rules are pure functions** (`domain/compliance/*`, `integrations/wasl.ts`): easy to test and to explain in an interview. There's no DB or clock inside them.
- **Expected errors are return values.** `assignTrip` returns `{ ok: false, code: "blocked", reasons }` instead of throwing, as the Next.js error-handling guide recommends. The UI shows the reason instead of crashing.
- **Availability vs. condition.** The engine only switches between `active` and `blocked`. A vehicle in the workshop keeps `in_maintenance`, and its compliance problems still show on the dashboard.
- **WASL shares a root cause with "tracker offline".** Grouping treats them as related, so one silent truck gives one incident, not two.
- **Renewal applies immediately.** After a renewal, `renewDocument` runs `syncCompliance` right away, so the block lifts and the incident resolves without waiting for the 20-second heartbeat.
- **Schema change:** migration `0002_compliance`. It adds `document_expired` and `wasl_not_transmitting` alert types, plus `renewal_started_at`, `renewed_at` and `previous_expires_at` on `documents`. WASL outages from the demo controls live in `system_state` (`wasl_outages`), so the simulator stays pure.

## Reports, preventive maintenance, driver scores, settings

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

## Dev-environment gotchas

- `next dev` loads page modules in short-lived `jest-worker` processes. Each one opened `./.data/pglite` a second time, which crashed the dev server's own PGlite connection ("Aborted()"). `db/client.ts` now gives those workers a stub instead of a real connection. This comes on top of the "migrate only on Vercel" fix, which is cherry-picked from `landing`.
- Next 16 error boundaries get `retry` (not `reset`).
- Next dev runs helper processes (jest-worker) that import page modules. With a
  single-process database like PGlite, a module that connects at import time gets opened
  twice and the local database breaks. Fix: detect the helper and don't connect there.
- Cookies are shared across ports on `localhost`, so two apps on 3100/3101/3102 log each
  other out.
