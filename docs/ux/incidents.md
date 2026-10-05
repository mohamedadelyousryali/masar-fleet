# Incidents

Board: FigJam page "2 · User flows", section "Incidents" (node `50:355`).

## What it is

An incident is **one real problem on one vehicle**, built from one or more alerts.

The system watches every vehicle all the time. Without grouping, one broken truck would send 5 separate alerts to everyone and nobody would know who is on it (alert fatigue). So the system:

- groups related alerts into one incident,
- sends it to the right team with a time limit (SLA),
- puts one named person on it (the assignee),
- escalates it if nobody picks it up.

The Incidents page tracks and coordinates problems. Small fixes happen on the incident itself (false alarm, driver contacted). Everything else happens in the module that owns it (Maintenance, Fuel, Dispatch).

## Rules: when an incident opens

| Alert | Fires when | Severity | Goes to | Clears itself when |
|---|---|---|---|---|
| Fuel anomaly | Fill-up bigger than the tank, **or** the station is more than 800 m from the truck, **or** the last 3 fills use 25% more than the truck's normal | Low | Ops Manager | – |
| Fault code | The vehicle's computer sends an engine fault code | Medium (critical codes: High) | Maintenance | – |
| Tracker / WASL silent | No signal for 15 min. After 2 hours: blocked from new trips (never stopped mid-trip) | High on a trip, Low when parked | Ops Manager | The signal comes back |
| Driver report | The driver picks a category in the app | Medium (police / medical: High) | Vehicle fault → Maintenance · Delivery → Dispatcher · Police / medical → Ops Manager | – |
| SOS / hard impact | SOS pressed, or a hard impact with no "I'm OK" within 60 s | Critical | Ops Manager + Dispatcher | – |

These rules, thresholds and time limits are fixed in the product. They are not editable in Settings.

Not incidents:
- **Idle too long** is removed from the system.
- **Expired documents** are handled in Compliance, not as incidents.

## For every alert

- Same vehicle, related alerts within 30 min → one incident (they join the open incident instead of opening a new one).
- Vehicle in the workshop → new alerts are added to its work order, not opened as incidents. Exceptions: tracker / WASL silent and SOS / hard impact still open incidents.
- A new incident goes to the right team's queue, routed automatically by type, with a time limit by severity.
- Time limits: Critical 5 · High 15 · Medium 30 · Low 60 min.
  - Low and medium count office hours only (Sun–Thu 08:00–17:00, Asia/Riyadh, fixed in code). After hours they wait for the morning.
  - Critical and high run 24/7. After hours they go straight to the Ops Manager.
- One named assignee per incident. Automatic if the team has one person.
- Notifications: only the assignee gets the push. Critical: everyone relevant (Ops Manager + Dispatcher for SOS). Before anyone is assigned, the team gets the notification.
- Problems that clear themselves (tracker back online) close the incident with a system note.
- Handing off closes the incident. Both sides link: the work order says "Opened from incident #123", and the closed incident links to the work order.
- Nothing that takes a truck off the road happens automatically. The system suggests; a person confirms.

## User goals → flows

| Goal | Flow |
|---|---|
| Handle a problem from alert to close | [Flow 2: Handle an incident](#flow-2-handle-an-incident) |
| Make sure nothing waits too long | [Flow 3: Escalation](#flow-3-escalation) |
| Give a problem to the right person | [Flow 4: Assign an incident](#flow-4-assign-an-incident) |
| Get help fast in an emergency | [Flow 5: SOS or accident](#flow-5-sos-or-accident) |

## Flow 2: Handle an incident

Starts:
- The system found a problem, **or**
- The driver reported a problem.

Steps:
1. Message: new incident in the team's queue + notification.
   - Nobody takes it in time (dashed, system) → [Flow 3: Escalation](#flow-3-escalation).
2. Incident page: what happened, vehicle, driver, timeline, time left.
3. **Assign to me**: the name goes on it (automatic if the team has one person).
4. Message: the system suggests the next step, ready to confirm in one click (e.g. fault code → open a work order).
5. Decision: **What does it need?**
   - **Nothing** → pick a reason: data error, already fixed, duplicate, pressed by mistake.
   - **A quick fix** → contact the driver, fix it, write a note.
   - **Work in another module** → hand it off: create a work order, fuel check or trip cover.
     - Continues in the Maintenance, Fuel or Dispatch flows (dashed; those sections are not reviewed yet).
6. Incident closed. The reason or note is saved. (end)

End states:
- Closed with a reason (nothing needed).
- Closed with a note (quick fix).
- Closed by hand-off, linked both ways to the work order / fuel check / trip cover.
- Closed by the system when the problem cleared itself (system note).

## Flow 3: Escalation

The ladder: **Assignee → Ops Manager → Admin**. A problem climbs one step each time the person holding it does not act within the time limit. It stops as soon as someone acts.

1. Nobody acted in time: not taken yet, or the assignee didn't act. (start)
2. Message: Ops Manager notified.
3. Decision: took it within the time limit?
   - **Yes** → go to step 6.
   - **No** → continue.
4. Message: Admin notified. Keeps getting reminded until someone takes it.
5. Admin takes it or assigns it to someone.
6. Assignee set: the incident has a name on it again. (end)
7. Back to [Flow 2](#flow-2-handle-an-incident), the incident page (dashed).

Rules:
- Office hours: Sun–Thu, 08:00–17:00 Riyadh time, fixed in the product.
- Low and medium: the time limit counts office hours only, so after hours they wait for the morning.
- Critical and high run 24/7. After hours they go straight to the Ops Manager (the Ops Manager is the on-call person; there is no separate on-call role). The Admin is the backup.
- No Ops Manager in the company → the Admin is the next step.
- No SMS in escalation: push and in-app alerts only.

## Flow 4: Assign an incident

1. Open an incident, from the list or a notification. (start)
2. Incident page.
3. **Assign**: choose who takes it.
4. Decision: to whom?
   - **Me** → go to step 5.
   - **Someone else** → message: they get a notification + a fresh time limit. Then step 5.
     - Not taken in time → [Flow 3: Escalation](#flow-3-escalation) (dashed).
5. Assigned: the name is on the incident. (end)

Who can assign:
- The current assignee, the Ops Manager and the Admin.
- "Someone else" = a person by name, from any team that handles incidents (Ops, Dispatch, Maintenance, Admin; **not Finance**). The incident's own team is listed first.
- Reports count the incident's age from the **first alert**, so reassigning never hides a delay.

## Flow 5: SOS or accident

Starts (both open the same check):
- The driver presses **SOS** in the driver app, **or**
- The tracker detects a **hard impact** (possible crash).

Steps:
1. Driver app asks loudly: **"Are you OK?"** Buttons: Someone is hurt · I need help · I'm OK. 60-second countdown.
2. Decision: driver's answer?
   - **I'm OK** → logged, no alert (false alarm). (end)
   - **Someone is hurt** → big buttons: call 911 / 997 first. Then continue to step 3.
   - **I need help**, or **no answer in 60 s** → continue to step 3.
3. Message: Critical incident. Ops Manager and Dispatcher notified together, live location attached.
4. Decision: someone in the office took it within 2 min?
   - **No** → [Flow 3: Escalation](#flow-3-escalation).
   - **Yes** → continue.
5. Driver sees: "Office got it – <name>" (e.g. "Office got it – Sara").
6. Office: **Call the driver**.
7. Decision: driver answers?
   - **Yes** → step 8.
   - **No** → **Call 911 and give the live location**, then step 8.
8. The office is on it. (end)
9. Continues in [Flow 2](#flow-2-handle-an-incident): what does it need? (cover trips, Najm report…) (dashed).

Edge cases:
- Driver can't press anything (injured or unconscious): no answer within 60 s counts as "I need help".
- Pressed by mistake: "I'm OK" logs it with no alert.
- Masar never calls 911 by itself. A sensor can be wrong (a bad pothole), so a person checks first, within minutes.
- No internet on the driver's phone: the SOS is sent as an SMS to the office, and the call buttons still show. This is the only use of SMS for incidents.
- Najm (accident report): the report number + photos go in the incident's closing note. Insurance is handled outside Masar.
- Depends on trackers with an impact sensor (G-sensor). See Tech backlog item 12.

## Decisions

Routing
- One problem on one vehicle; related alerts within 30 min join it.
- Goes to the right team by type, with one named assignee.
  - Assign: the assignee, Ops or Admin. Any team except Finance.
- Rules are fixed in the product (see the rules table).

Time & escalation
- Critical 5 · High 15 · Medium 30 · Low 60 min.
  - Low and medium: office hours only (Sun–Thu 08:00–17:00).
- Assignee → Ops Manager → Admin.
  - After hours: critical and high go straight to Ops.

Handling
- The system suggests the next step, a person confirms. No truck stops automatically.
- Close with: no action (reason) · quick fix (note) · hand off (closes and links).
- SOS or hard impact → "Are you OK?" → Critical to Ops + Dispatcher.
  - Najm: report number + photos in the closing note.

## Dependencies (Tech backlog on the board)

Must exist before the incident flows work end to end:

| # | Item | Needed by |
|---|---|---|
| 1 | Server-side permissions table (role × module × view / act / approve) | Assign, Handle |
| 2 | Background scheduler, every minute (today the engine runs only while a tab polls) | Rules, Escalation, office hours |
| 3 | Named owners: incidents owned by a person, not only a role | Assign, Handle, Escalation |
| 4 | Role enum migration: remove `fuel_controller`, `owner`; add `finance`; escalation Ops → Admin with re-notify | Escalation, routing |
| 6 | Conflict protection ("Someone else just did this") | Assign to me |
| 7 | File storage (photos) | SOS / Najm photos |
| 8 | Notifications: in-app bell for all; push for assignee / critical / escalation / SOS | All flows |
| 12 | Crash detection: tracker G-sensor hard-impact events + the 60-second "Are you OK?" check in the driver app | SOS |

## Implementation checklist

Gaps between this spec and `main`. Grouped so each group can be built on its own branch. Do the **Foundations** group first.

### A. Foundations (roles, data model, scheduler)

- [ ] `src/db/schema.ts` `roleEnum`: remove `owner`, `fuel_controller`; add `finance`. Migrate existing rows (owner → admin, fuel_controller → ops_manager). Update seeds (`src/db/seed-data.ts`, `src/db/seed-history.ts`).
- [ ] `incidents`: make `ownerUserId` the **assignee** (rename to `assigneeUserId` or document it) and add `assignedAt` (the time limit restarts from here). Keep `ownerRole` as the team.
- [ ] `incidents`: add a close outcome: `closeKind` (`no_action` | `quick_fix` | `hand_off` | `auto_cleared`), `closeReason` (`data_error` | `already_fixed` | `duplicate` | `pressed_by_mistake`), `closeNote`.
- [ ] `incidentStatusEnum`: today `open, acknowledged, escalated, in_progress, resolved, closed, dismissed`. The flow needs only: open (no assignee), assigned, closed. Decide whether to collapse; at minimum, hand-off must go to closed (today `markInProgress` moves it to `in_progress`) and `resolved`/`dismissed` must map to the three close kinds.
- [ ] `alertTypeEnum`: remove `idle_too_long` and `document_expired`; merge `tracker_offline` + `wasl_not_transmitting` into one "Tracker / WASL silent" rule (or keep both types but one rule and one incident); add `sos` and `hard_impact`.
- [ ] Background scheduler running `runEngine` every minute, independent of open tabs (today `src/app/api/tick/route.ts` is called by the live map poll; `MIN_INTERVAL_MS` 20 s in `src/server/engine.ts`).
- [ ] Office-hours helper in `src/domain/` (Sun–Thu 08:00–17:00 Asia/Riyadh, constant, not a setting) with "add N business minutes" and "is office hours now".

### B. Rules (alert intake and routing)

- [ ] `src/domain/incident/routing.ts` `ALERT_DEFAULTS`:
  - fuel_anomaly: `high` / `fuel_controller` → **Low / ops_manager**.
  - fault_code: keep Medium / maintenance; add **High for critical codes** (needs a list of critical codes).
  - tracker_offline: `medium` → **High when the vehicle is on a trip, Low when parked** (severity decided at fire time).
  - wasl_not_transmitting: `high` → same as tracker rule.
  - driver_issue: always `maintenance` today → **route by category**: vehicle fault → Maintenance, delivery → Dispatcher, police / medical → Ops Manager (High). `issueCategoryEnum` lacks delivery / police / medical.
  - Remove `idle_too_long` and `document_expired` rows.
- [ ] `src/server/operations.ts` `reportIssue`: today `accident` or "can't continue" → `critical`. Per the table, driver reports are Medium (police / medical High); accidents go through the SOS flow.
- [ ] `src/simulator/engine.ts` `OFFLINE_AFTER_MS` is 10 min → **15 min**.
- [ ] Tracker silent for 2 h → blocked from new trips, never stopped mid-trip (check against `src/domain/compliance/block-rules.ts`; trips already `in_progress` must finish).
- [ ] `src/server/engine.ts` `conditionRules`: remove the idle rule. `syncCompliance`: stop raising `document_expired` incidents (Compliance handles them).
- [ ] `src/domain/incident/grouping.ts`: remove the `idle_too_long` and `document_expired` groups; workshop exception today is only `tracker_offline` → also WASL silent, SOS, hard impact.
- [ ] Workshop: today alerts on a vehicle `in_maintenance` are **dropped** (`suppress`, `incidentId` null). They must be **added to the vehicle's open work order** (link alert → work order, show on the work order).
- [ ] Remove editable thresholds: `src/domain/settings/thresholds.ts`, `src/server/settings.ts` `getThresholds`, `src/components/settings/thresholds-form.tsx`, Settings page section. Fuel limits become constants in `src/domain/fuel/anomaly.ts` (25%, 800 m); drop `idleMinutes`. (`serviceSoonKm/Days` belong to Maintenance, not reviewed yet; leave them but note the "fixed in product" decision.)
- [ ] Self-clearing: tracker back online closes the incident with a system note (today it goes `acknowledged` → `resolved` with `auto_cleared`; must end in closed with `closeKind = auto_cleared`).

### C. Flow 2: Handle an incident

- [ ] Incident page shows: what happened, vehicle, driver, timeline, **time left** for every active state (today only shown while `open`), assignee name.
- [ ] Replace "Acknowledge" with **Assign to me** (sets assignee). Auto-assign when the team has exactly one active person.
- [ ] **Suggested next step**, ready to confirm in one click, computed in `src/domain/incident/` from the alerts (e.g. fault code → open a work order; fuel anomaly → open fuel check; trips need cover → Dispatch). Today the page only shows shortcut links.
- [ ] "What does it need?" close panel with the three outcomes:
  - Nothing → required reason from the fixed list.
  - Quick fix → required note.
  - Hand off → create work order / fuel check / trip cover, then **close the incident** and link both ways ("Opened from incident #123" on the target; link on the closed incident).
- [ ] Remove the separate resolve → close → reopen steps in `src/components/incidents/incident-actions.tsx` and `incidentAction` in `src/server/actions.ts`.
- [ ] Only the assignee (or someone above, per roles) can close; check the role on the server (`incidentAction` only calls `requireUser`).
- [ ] Incidents list (`src/app/[lang]/(office)/incidents/page.tsx`): "Mine" = assigned to me (today = routed to my role); show assignee column; SLA breach computed with office hours.
- [ ] Notifications: new incident → team (queue + notification); after assignment only the assignee gets the push; critical → everyone relevant.
- [ ] Fuel fraud verdict in `src/server/operations.ts` reassigns to `ops_manager` with no person; revisit when the Fuel section is reviewed (fuel anomalies now go to Ops from the start).

### D. Flow 3: Escalation

- [ ] `ESCALATE_TO` in `src/domain/incident/routing.ts`: today role-based and ends at `owner`. Replace with the ladder **assignee → Ops Manager → Admin**; if the company has no Ops Manager, go to Admin.
- [ ] `escalate()` in `src/server/engine.ts` only looks at status `open` and runs once. It must also escalate an **assigned incident whose assignee did not act** in time, climb one step per missed time limit, and stop when someone acts.
- [ ] Admin step: re-remind until someone takes it (repeat notification each time limit).
- [ ] Time limit uses office hours for Low / Medium (today `openedAt + slaMinutes` in wall-clock minutes, in `escalate()` and both incident pages).
- [ ] After hours: Critical / High go straight to the Ops Manager on creation.
- [ ] No SMS in escalation; push + in-app only.
- [ ] Severity upgrade on attach (`raiseAlert`) resets `slaMinutes`; define whether the limit restarts (suggest: keep the original start, use the shorter limit).

### E. Flow 4: Assign an incident

- [ ] **Assign** action on the incident page: picker of people by name from Ops, Dispatch, Maintenance, Admin (not Finance), incident's own team first.
- [ ] Allowed for: current assignee, Ops Manager, Admin. Enforced on the server.
- [ ] New assignee gets a notification and a **fresh time limit** (`assignedAt`); not taken in time → Flow 3.
- [ ] Timeline event for each assignment (from → to, by whom).
- [ ] Reports: incident age always from the **first alert** (`openedAt`), never from `assignedAt`. Check `minutesToResolve` in `src/domain/incident/lifecycle.ts` and report queries.
- [ ] Conflict protection on "Assign to me" when two people click at once (Tech backlog 6).

### F. Flow 5: SOS or accident

- [ ] Driver app: SOS today lands on the report page with "accident" preselected (`src/app/[lang]/driver/(app)/report/page.tsx`). Replace with the **"Are you OK?"** screen: loud, three buttons, 60-second countdown.
  - I'm OK → log only, no alert.
  - Someone is hurt → big call buttons 911 / 997, then raise the incident.
  - I need help / no answer in 60 s → raise the incident.
- [ ] Hard-impact events from the tracker open the same screen on the driver's phone (no crash detection exists today; needs G-sensor events, Tech backlog 12).
- [ ] New alert types `sos` / `hard_impact`: Critical, team **Ops Manager + Dispatcher** (today `driver_issue` goes to Maintenance), live location attached, bypass the workshop rule.
- [ ] Office must take it within **2 minutes**, otherwise Flow 3.
- [ ] When someone takes it, the driver sees "Office got it – <name>".
- [ ] Incident page for SOS: prominent **Call the driver** and the live location (to read to 911 if the driver does not answer). Masar never calls 911 itself.
- [ ] Offline fallback: no internet → SOS sent as an SMS to the office; call buttons still work.
- [ ] Closing note supports the Najm report number + photos (needs file storage, Tech backlog 7).
