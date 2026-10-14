# UX specs

What each part of Masar does for the user: pages, flows and decisions. One file per module.
Source of truth for flows: the FigJam board, page "2 · User flows": https://www.figma.com/board/LGOICI5Tff4i4N2jCxzVSP

| Module | File |
|---|---|
| Sign in & roles | [sign-in-and-roles.md](sign-in-and-roles.md) |
| Monitoring (Live map, Vehicles, Drivers) | [monitoring.md](monitoring.md) |
| Shipments | [shipments.md](shipments.md) |
| Incidents | [incidents.md](incidents.md) |
| Maintenance | [maintenance.md](maintenance.md) |
| Fuel | [fuel.md](fuel.md) |
| Compliance | [compliance.md](compliance.md) |
| Reports | [reports.md](reports.md) |
| Users & settings | [users-and-settings.md](users-and-settings.md) |
| Overview, Messages, Driver app | Not written yet |

## How a file is laid out

**What it is & why** → **Pages** → **Flows** (numbered steps; branches indented under the decision) → **Decisions**.

## Words used everywhere

| Word | Meaning |
|---|---|
| Alert | One signal from a rule (fuel check, fault code, silent tracker, driver report, SOS). Not work by itself. |
| Incident | One real problem on one vehicle, built from related alerts. Has a team, severity, time limit and one assignee. |
| Assignee | The one person working on an incident. |
| SLA (time limit) | Minutes to act before it escalates: Critical 5, High 15, Medium 30, Low 60. |
| Office hours | Sun–Thu, 08:00–17:00 Riyadh. Low and medium time limits only count inside them. |
| Escalation | Nobody acted in time → it moves up: assignee → Ops Manager → Admin. |
| Hand-off | Sending the work to the module that owns it (work order, fuel check, shipment). The incident closes and both link to each other. |
