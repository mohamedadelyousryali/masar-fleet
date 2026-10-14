# Incidents

Board: FigJam page "2 · User flows", section "Incidents" (node `50:355`).

## What it is

An incident is **one real problem on one vehicle**, built from one or more alerts.

The system watches every vehicle all the time. Without grouping, one broken truck would send 5 separate alerts to everyone and nobody would know who is on it (alert fatigue). So the system:

- groups related alerts into one incident,
- sends it to the right team with a time limit (SLA),
- puts one named person on it (the assignee),
- escalates it if nobody picks it up.

The Incidents page tracks and coordinates problems. Small fixes happen on the incident itself (false alarm, driver contacted). Everything else happens in the module that owns it (Maintenance, Fuel, Shipments).

## Rules: when an incident opens

| Alert | Fires when | Severity | Goes to | Clears itself when |
|---|---|---|---|---|
| Fuel anomaly | Fill-up bigger than the tank, **or** the station is more than 800 m from the truck, **or** the last 3 fills use 25% more than the truck's normal | Low | Ops Manager | – |
| Fault code | The vehicle's computer sends an engine fault code | Medium (critical codes: High) | Maintenance | – |
| Tracker / WASL silent | No signal for 15 min. After 2 hours: blocked from new trips (never stopped mid-trip) | High on a trip, Low when parked | Ops Manager | The signal comes back |
| Driver report | The driver picks a category in the app | Medium (police / medical: High) | Vehicle fault → Maintenance · Delivery → Dispatcher · Police / medical → Ops Manager | – |
| SOS / hard impact | SOS pressed, or a hard impact with no "I'm OK" within 60 s | Critical | Ops Manager + Dispatcher | – |

The Admin tunes when alerts fire (Settings → Alert rules); who gets them, escalation, time limits and office hours are fixed in code.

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
     - Continues in the Maintenance, Fuel or Shipments flows (dashed; see [shipments.md](shipments.md)).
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
- The Admin tunes when alerts fire (Settings → Alert rules); who gets them, escalation, time limits and office hours are fixed in code.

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
