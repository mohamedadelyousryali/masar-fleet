## P5: study notes (Stay legal: compliance, WASL, block rules)

**Outcome:** "I'm never surprised by an expired document or WASL problem."
**Exit criterion met:** a compliance score exists, and a blocked vehicle can't be dispatched (the server refuses, with the reason).

### What was built
- **Compliance page** (`/compliance`): one score (passing checks / all checks) with its breakdown (WASL, vehicle documents, operating cards, driver documents), four KPIs, a "What to do next" list (most urgent first), blocked vehicles and drivers with the exact reasons, per-vehicle WASL status, and a 30/60/90-day expiry tracker (vehicles or drivers, with Hijri dates).
- **Renewal workflow** (`/compliance/documents/[id]`): expiring → renewal started → renewed. "Renewed" records the new number and expiry date. The file upload is simulated and says so. Only the ops manager and admin can renew. Other roles see the page read-only.
- **Block rules** (`domain/compliance/block-rules.ts`): a vehicle is blocked when a critical document (Istimara, insurance, operating card) has expired, or when it has sent nothing to WASL for 15+ minutes. A driver is blocked when their license, driver card or Iqama has expired.
- **WASL mock** (`integrations/wasl.ts`): "is this vehicle transmitting?" comes from our own tracker data. 5 minutes of silence is a warning ("delayed"). 15 minutes is "not transmitting" and blocks the vehicle.
- **Engine** (`syncCompliance` in `server/engine.ts`): expired documents and WASL silence are *conditions*. When one starts, the engine opens an incident owned by the ops manager (high severity), sets the vehicle to `blocked`, and sends its remaining assigned trips back to dispatch. When it clears (the document is renewed, the signal is back), the engine sets the vehicle back to `active` and resolves the incident automatically.
- **Dispatch**: suggestions skip blocked vehicles. A "pick any vehicle" selector lets the dispatcher try a blocked one, and the **server** refuses with the reason ("Insurance expired 4 days ago"). The board shows which vehicles are blocked in the branch.
- **Other places**: a banner on the vehicle profile (blocked + why, or expiring soon, plus WASL status), a compliance card on the overview, the number of blocking problems on the sidebar, and a "Renew" shortcut on compliance incidents.
- **Demo controls**: "Cut WASL signal on a truck" and "Restore WASL signal" play the WASL story end to end.
- **Seed story** (deterministic): one Dammam truck blocked by expired insurance, one Jeddah truck blocked because WASL has been silent for 25 minutes, one truck with a 12-minute WASL warning, two trucks a few days from being blocked (one renewal already started), and one driver with an expired driver card.

### Key decisions and why
- **One snapshot, many readers.** `complianceSnapshot()` computes who is blocked and why. The engine, dispatch (server check + UI), and every screen read it, so the reason the dispatcher sees is the reason the server used.
- **Rules are pure functions** (`domain/compliance/*`, `integrations/wasl.ts`): easy to test and to explain in an interview. There's no DB or clock inside them.
- **Expected errors are return values.** `assignTrip` returns `{ ok: false, code: "blocked", reasons }` instead of throwing, as the Next.js error-handling guide recommends. The UI shows the reason instead of crashing.
- **Availability vs. condition.** The engine only switches between `active` and `blocked`. A vehicle in the workshop keeps `in_maintenance`, and its compliance problems still show on the dashboard.
- **WASL shares a root cause with "tracker offline".** Grouping treats them as related, so one silent truck gives one incident, not two.
- **Renewal applies immediately.** After a renewal, `renewDocument` runs `syncCompliance` right away, so the block lifts and the incident resolves without waiting for the 20-second heartbeat.
- **Schema change:** migration `0002_compliance`. It adds `document_expired` and `wasl_not_transmitting` alert types, plus `renewal_started_at`, `renewed_at` and `previous_expires_at` on `documents`. WASL outages from the demo controls live in `system_state` (`wasl_outages`), so the simulator stays pure.

### Dev-environment fix worth knowing
`next dev` loads page modules in short-lived `jest-worker` processes. Each one opened `./.data/pglite` a second time, which crashed the dev server's own PGlite connection ("Aborted()"). `db/client.ts` now gives those workers a stub instead of a real connection. This comes on top of the "migrate only on Vercel" fix, which is cherry-picked from `landing`.
