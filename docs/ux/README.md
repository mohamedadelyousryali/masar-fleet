# UX specs

This folder holds the finished UX decisions for Masar Fleet, written so a coding agent can build from them.

- Source of truth: the FigJam board, page "2 · User flows": https://www.figma.com/board/LGOICI5Tff4i4N2jCxzVSP
- One file per board section. A section is written here only after it is reviewed on the board.
- If this folder and the board disagree, the board wins. Fix the file.
- Sections are organised by function (what the work is), not by role.

## Status

| Section | Status | File |
|---|---|---|
| Sign in & roles | Done | [sign-in-and-roles.md](sign-in-and-roles.md) |
| Incidents | Done | [incidents.md](incidents.md) |
| Shipments (Dispatch and Trips merged) | Done (decided by the product owner) | [shipments.md](shipments.md) |
| Messages | Not reviewed yet | – |
| Maintenance | Done (decided by the product owner) | [maintenance.md](maintenance.md) |
| Fuel | Done (decided by the product owner) | [fuel.md](fuel.md) |
| Reports | Done (decided by the product owner) | [reports.md](reports.md) |
| Users & settings | Done (decided by the product owner) | [users-and-settings.md](users-and-settings.md) |
| Driver app (mobile) | Not reviewed yet | – |
| Compliance | Done (decided by the product owner) | [compliance.md](compliance.md) |
| Monitoring (Live map, Vehicles, Drivers) | Done (decided by the product owner) | [monitoring.md](monitoring.md) |
| Overview | Not reviewed yet (out of scope for this pass) | – |

Do not build from a section that is not reviewed yet. Where a done section links to one (for example "continues in the Maintenance flow"), build only the link.

## How to read a flow

Each board section has the same parts: **What it is & why**, one or more **Flow** diagrams, and **Decisions**. In the Markdown files, flows are numbered steps; branches are indented under the decision that creates them.

Shapes on the board:

| Shape | Meaning |
|---|---|
| Ellipse | Start or end of a flow |
| Hexagon | Action (the user does something) |
| Rounded rectangle | Page or screen |
| Trapezoid | Message (what the system shows or sends) |
| Diamond | Decision (a question with labelled branches) |
| Rounded rectangle starting with ↗ | Link to another flow or section |

Lines:

| Line | Meaning |
|---|---|
| Solid | Primary flow |
| Dashed | Secondary flow (optional, or triggered by the system) |

## Glossary

| Term | Meaning |
|---|---|
| Alert | One signal from a rule: a fuel check, a fault code, a silent tracker, a driver report, an SOS. An alert is not work by itself. |
| Incident | One real problem on one vehicle, built from one or more related alerts. It has a team, a severity, a time limit and one assignee. |
| Assignee | The one named person working on an incident. Set by "Assign to me", by someone assigning it, or automatically when the team has one person. |
| SLA (time limit) | Minutes someone has to act before the incident escalates: Critical 5, High 15, Medium 30, Low 60. |
| Office hours | Sunday to Thursday, 08:00–17:00, Asia/Riyadh. Fixed in code. Low and medium time limits only count inside office hours. |
| Escalation | When the holder does not act in time, the incident moves one step up: assignee → Ops Manager → Admin. |
| Hand-off | Sending the work to the module that owns it (work order, fuel check, shipment cover). The incident closes at hand-off and both records link to each other. |
