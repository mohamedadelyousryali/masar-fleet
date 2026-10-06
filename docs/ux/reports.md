# Reports

Decided by the product owner (not yet drawn on the FigJam board).

## What it is & why

Reports answer the owner's and Finance's questions without opening every module: **is the fleet getting cheaper to run, and where does the money and time go?**

Every number comes from day-to-day work already in the system (fill-ups, fuel checks, work orders, shipments, incidents). Nothing is typed into Reports. Anyone who can open Reports can also build their own report, save it, and download it.

Who sees it: Admin, Ops Manager, Finance (sidebar item **Reports**, Insights group).

## Model

| Term | Meaning |
|---|---|
| Report tab | A ready-made page for one area: Fleet, Fuel, Maintenance, Shipments, Incidents. KPI tiles + charts. |
| Custom report | One source + one "group by" + up to 3 measures + a chart type, with filters. Built in the report builder. |
| Source | The rows a custom report counts: Fill-ups, Fuel checks, Work orders, Shipments, Incidents. |
| Group by | The rows of the result: vehicle, driver, branch, week, month, status, customer… (depends on the source). |
| Split by | Optional second dimension: each value becomes a series (stacked bars, several lines). Top 6 + "Other". |
| Measure | A number per group: count, sum (SAR, litres, hours), average (MTTR), rate (on-time %, SLA met %). |
| Saved report | A custom report saved under a name. Private by default; can be shared with everyone who sees Reports. |

Period and branch work the same everywhere: last 4 / 8 / 12 weeks or custom dates (Riyadh days), one branch or all.

### Sources

| Source | Counts rows… | Group / split by | Measures |
|---|---|---|---|
| Fill-ups | fuel-card and driver-logged fills in the period | vehicle, vehicle type, driver, branch, station, week, month | fill-ups, litres, spend (SAR), SAR per litre, L/100 km |
| Fuel checks | checks whose incident opened in the period | verdict (or Waiting), vehicle, driver, branch, week, month | checks, fraud verdicts, waiting |
| Work orders | work orders opened in the period | vehicle, vehicle type, branch, workshop, status, kind (scheduled / unplanned), week, month | work orders, completed, cost (SAR), average cost, downtime (h) |
| Shipments | shipments whose delivery window starts in the period | customer, branch, driver, vehicle, status, week, month | shipments, delivered, failed, on-time %, weight (t) |
| Incidents | incidents opened in the period | type, severity, outcome, branch, vehicle, week, month | incidents, MTTR (min), met time limit %, escalated |

Definitions (also in "How these numbers are calculated" on each tab):

- L/100 km: litres ÷ distance since the vehicle's previous fill-up × 100; fills without a previous one are left out.
- On time: delivered before the window closed. Failed counts as late. Shipments not finished don't count.
- Met time limit: the incident was never escalated (escalation happens exactly when the time limit runs out).
- MTTR: minutes from opening to closing, closed incidents only.
- Downtime: from check-in at the workshop to completed (or now, if still in the workshop).
- Kind of work order: a scheduled service (preventive plan) or an unplanned repair.

## Reports page

Tabs on top (links with `?tab=`, period and branch kept when switching): **Fleet** · **Fuel** · **Maintenance** · **Shipments** · **Incidents** · **Saved**.

Header actions: **New report** (opens the builder) and **Download** (Excel, CSV, PDF).

Filter row under the tabs: period, branch.

| Tab | KPI tiles | Charts |
|---|---|---|
| Fleet | cost/km, total spend, distance, MTTR, on-time, utilization (with trend vs first half) | cost/km by week, where the money goes, MTTR, L/100 km, fuel anomalies, utilization, top cost drivers, cost by vehicle table |
| Fuel | litres, spend, SAR/L, L/100 km, checks waiting, fraud verdicts | spend by week, L/100 km by week, checks by verdict (donut), top vehicles by spend, drivers with fraud verdicts |
| Maintenance | opened, completed, cost, planned share, downtime, average cost | opened by week split by kind, cost by kind (donut), downtime by vehicle, work orders by workshop |
| Shipments | shipments, delivered, failed, on-time %, weight | by week split by status, on-time % by week, top customers, on-time % by driver |
| Incidents | incidents, MTTR, met time limit %, escalated | by week split by severity, by type, MTTR by week, met time limit % by type |
| Saved | — | list of saved reports: mine and shared with me |

Every chart card (Fuel to Incidents) has **Customize**: it opens the builder with that chart's settings, ready to change.

Every chart has a tooltip, a legend when it has 2+ series, and the table behind it under "Show data".

## Report builder (`/reports/builder`)

Left: settings. Right: the result (chart on top, table under it).

Settings, in order:

1. **Source**.
2. **Group by**.
3. **Measures** (1–3). Measures with different units get their own chart, one under the other (never two y-axes).
4. **Split by** (optional; turns bars into stacked bars and one line into several).
5. **Chart**: Bar, Horizontal bar, Line, Donut, Table only. Donut only for one measure that adds up (count / sum) and no split. Week / month read best as Bar or Line; the builder picks Line for them by default.
6. **Filters**: any group-by dimension = a value (e.g. Status = Failed). Several allowed.
7. **Sort**: biggest first / smallest first / by name. Weeks and months are always in time order.
8. **Show**: top 5 / 10 / 20 / all; the rest is folded into "Other".
9. Period and branch (same control as the tabs).

Everything is in the URL: a built report can be bookmarked or pasted to a colleague.

Actions on the result: **Save**, **Download** (CSV, Excel, PDF).

## Downloads

| Format | What's in it |
|---|---|
| Excel (.xlsx) | One sheet per table: on a tab, one sheet per chart (+ the vehicles table on Fleet); in the builder, the result table. Arabic sheets open right-to-left. Numbers stay numbers. |
| CSV | One table (picked from the menu). UTF-8 with BOM so Excel shows Arabic; plain numbers. |
| PDF | The browser's print dialog on a print layout: Masar header, report name, period, branch, date printed, charts and tables; sidebar and buttons hidden. "Save as PDF". |

File names: `masar-<report>_<from>_<to>[_<branch>].<ext>`.

## Flows

### Flow 1: Read a ready-made report

1. Sidebar → Reports. Opens on Fleet, last 12 weeks, all branches.
2. Pick a tab (Fuel, Maintenance…), change period or branch.
3. Hover a chart for the numbers; "Show data" for the table.
4. Download → Excel / CSV / PDF.

### Flow 2: Customize a chart

1. On a tab, a chart → **Customize**.
2. The builder opens with that chart's source, group by, measures, split and chart type.
3. Change what's needed (e.g. group by driver instead of vehicle, add a filter Status = Failed).
4. Continue to Flow 4 (save) or download.

### Flow 3: Build a report from scratch

1. Reports → **New report**.
2. Pick a source → group by → measures (the builder starts with sensible defaults: count, grouped by week, Line).
3. Optional: split, filters, chart type, sort, top N, period, branch.
4. The result updates on every change.
5. Download, or save (Flow 4).

### Flow 4: Save and share

1. Builder → **Save** → name (required) + "Share with everyone who sees Reports" (off by default) → Save.
2. It appears in Reports → Saved, under "My reports" (and under "Shared" for others if shared).
3. Opening a saved report opens the builder with its settings; the name is shown on top.
   - Change it → **Save** updates it (owner only), **Save as new** keeps the original.
   - Not the owner → only **Save as new**.
4. Owner can rename, share / unshare, or delete it from the Saved list. Delete asks to confirm.

### Flow 5: Finance month-end

1. Reports → Fuel (or Maintenance), custom period = the month.
2. Download → Excel. Each chart is a sheet, ready to paste into the month-end pack.

## Decisions

- Reports read; they never change data. No action buttons that jump into work (that's what the modules are for), only links to the module where the number came from (vehicle, driver).
- One engine for tabs and builder: every chart on the Fuel…Incidents tabs is a saved-style builder config, so Customize opens exactly what you see.
- A saved report keeps its period as chosen (e.g. "last 4 weeks" stays relative; custom dates stay fixed).
- Shared reports are read by everyone with Reports; only the owner changes or deletes them. Admin can delete any.
- No scheduled e-mail reports for now (needs a mail sender; later).
- PDF is printed by the browser, not built on the server: same look as the screen, no extra service.
- Maintenance role doesn't see Reports (its numbers are on its own pages); Dispatcher neither.
- Demo data: 12 weeks of simulated history; earlier periods show an empty state with the first date that has data.

## Open questions

1. Should Finance get a cost centre / account code per branch in the Excel export for their ERP? (Not built.)
