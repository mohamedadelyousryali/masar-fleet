# Masar: components audit (all routes)

Method: read every `page.tsx`/`layout.tsx` under `src/app/[lang]` and all of `src/components/**`, grepped for repeated inline UI, and checked `/en/overview`, `/ar/vehicles`, `/ar/shipments`, `/ar/maintenance` and `/ar/driver/login` (mobile) in the browser. The driver app pages behind sign-in were audited from code only.

## 1. Routes scanned (49 pages + 4 layouts, each in `/ar` and `/en`)

| Area | Routes |
|---|---|
| Public / auth (6) | `/` (landing), `/login`, `/forgot-password`, `/reset-password`, `/invite`, `/demo` |
| Office: monitor (5) | `/overview`, `/map`, `/incidents`, `/incidents/[id]`, `/compliance` (+ `/compliance/vehicles/[id]`, `/drivers/[id]`, `/documents/[id]`) |
| Office: operate (6) | `/shipments`, `/shipments/new`, `/shipments/import`, `/shipments/[id]`, `/messages`, `/messages/[driverId]` |
| Office: fleet (4) | `/vehicles`, `/vehicles/[id]` (7 tabs), `/drivers`, `/drivers/[id]` |
| Office: maintain (7) | `/maintenance` (board + history), `/maintenance/new`, `/maintenance/schedule`, `/maintenance/[id]`, `/fuel`, `/fuel/import`, `/fuel/[incidentId]` |
| Office: admin (11) | `/reports`, `/reports/builder`, `/users`, `/users/[id]`, `/settings`, `/settings/{profile,password,notifications,branches,workshops,alert-rules}` |
| Driver (7) | `/driver/login`, `/driver/forgot-pin`, `/driver` (today), `/driver/report`, `/driver/fuel`, `/driver/messages`, `/driver/me` |
| Shells | `[lang]/layout`, `(office)/layout` (sidebar + header), `settings/layout` (sub-nav), `driver/(app)/layout` (bottom nav); 15 `loading.tsx`, 6 `error`/`not-found` |

## 2. Ranked inventory

Counts are the number of importing files, or the number of inline copies found.

| Sev | Component | Level | Files | Used in | Problems |
|---|---|---|---|---|---|
| **P0** | **Button** | atom | `atoms/button.tsx` | 59 files; nearly every route | **The driver app never uses it:** about 20 hand-made `<button>`s in `driver/*` (`h-11/12/14/20`, `rounded-xl` vs `rounded-2xl`, `disabled:opacity-50` vs `60`, **no focus ring**). It has no touch size (h-14) and no `success`/`danger-solid` variant, so `trip-button` and `safety-check` hand-make them. It has no `loading` prop, so `LoaderCircle animate-spin` is copied into 12 files. All 4 auth forms override it with `size="lg" className="h-11"`. `secondary` and `destructive` hovers use raw `color-mix`. |
| **P0** | **Input** (+ `inputClass`) | atom | `atoms/input.tsx`, `settings/field.tsx#inputClass` | `Input` has 2 importers; `inputClass` has 14; about 90 raw `<input>`s in 36 files | **4 different text-field looks:** `Input` (control-height, transparent background, focus-ring), `inputClass` (h-9, bg-surface, **no `outline-none`/`focus-ring`**, so the browser's default outline shows), auth (`h-11 rounded-lg`, repeated in 4 files) and driver (`h-14 rounded-2xl`, `pin-reset` `field`). Disabled styles differ (`opacity-50` vs `60`). There are no leading/trailing icon slots (the driver phone field and the DataTable search hand-roll them). |
| **P0** | **Field** (label + control + hint/error) | molecule | `settings/field.tsx`; local copy `maintenance/new-work-order-form.tsx#Field` | 10 files; shipments, maintenance, users, compliance, reports, settings | Lives in `settings/` but is used everywhere. One duplicate exists. Auth and driver forms hand-roll their labels. The error has `role=alert` but no `aria-describedby` link to the control. The label wraps the control, so a group (radio/chip) gets the wrong semantics. |
| **P0** | **Alert / Callout** (inline banner) | molecule | not extracted yet (`FormStatus` covers one line only) | about 27 copies: login, invite, reset, 4 auth forms, maintenance/[id] (x2), incidents/[id], shipments/[id], driver today, wo-phase2, new-WO, thresholds, pending-import, fuel import/verdict, manual-assign, live map | Same shape, many recipes: `bg-danger-solid/10` vs `bg-danger-subtle`, border vs none, `rounded-lg` vs `rounded-xl`, `px-3 py-2`, `p-2`, `p-3` or `p-4`. About 65 `bg-*-solid/N` opacity tints are used **instead of the `*-subtle` tokens**. Some copies have `role="alert"`, others have none. |
| **P0** | **StatusBadge** + **Badge** + count pill | atom | `atoms/status-badge.tsx`, `atoms/badge.tsx` | StatusBadge: 25 files; Badge: 2 files; about 10 hand-made pill `<span>`s | Two badge atoms with different vocabularies (`Tone` ok/info/warn/danger/neutral vs `variant` default/secondary/destructive…). Count pills are hand-made in the sidebar, notification bell, maintenance tabs, the incidents tab and the board column (`bg-warning-solid/20`, `bg-neutral-subtle`, `bg-danger-solid`: 3 looks). The tone maps (vehicle/trip/WO…) live in a UI file; they belong in the domain. |
| **P0** | **Card** / Surface | atom | `atoms/card.tsx` | 22 files use Card; about 60 raw `rounded-xl border bg-surface` divs in 19 files | Two edge treatments: Card = `ring-thin` + `shadow-surface`; raw divs = `border`, no shadow. Raw divs mix radius `lg`/`xl`/`2xl` and padding `p-3`/`p-4`/`p-6`/`px-4 py-3`. The driver app uses `rounded-2xl` cards throughout. |
| **P0** | **Table** (cells) inside DataTable | atom/organism | `atoms/table.tsx` (**0 importers**), `organisms/data-table.tsx` | Raw `<table>` in 23 files: vehicles, drivers, shipments, maintenance, fuel, incidents, users, compliance, settings x3, reports x4, imports x2, live map | The Table atom is unused. Every page restyles `th`/`td`: `px-4 py-3`, `px-3 py-3` or `px-1.5 py-1.5`; `text-body-strong` vs `font-medium`; `text-end!` with `!important` 27 times for numbers; column widths in `%`. DataTable is only a toolbar + pager shell (`empty: boolean`, no loading/error rows, no sort). |
| **P0** | **Tabs** (underline) | molecule | not extracted yet (`maintenance/maintenance-tabs.tsx` is page-specific) | 7 copies: vehicles/[id], reports, users, incidents, compliance, maintenance, compliance entity docs | Same `-mb-px border-b-medium px-3 py-2` recipe pasted 7 times. Only `entity-docs` uses `role=tablist`/`aria-selected`; the others are links with `aria-current`. **No focus ring on any of them.** Counts inside tabs are hand-made pills. |
| **P0** | **EmptyState** (+ NoAccess / NotFound / PageError) | molecule | `molecules/no-access.tsx`, `not-found-state.tsx`, `page-error.tsx` | NoAccess: 30 files; plus about 6 inline empties (incidents, vehicle-upkeep x2, reports fleet tab, report chart, saved-list `Empty`) | Three molecules repeat the same dashed box (`grid place-items-center rounded-xl border border-dashed py-20`). Inline copies use `py-10`/`py-16`/`py-20` and `rounded-lg` vs `xl`. NoAccess renders an **`<h1>`** for the message (a second h1 under the page header). |
| **P0** | **Driver full-screen overlay / dialog** | organism | `driver/safety-check.tsx`, `driver/change-card.tsx` (inline) | `/driver`, `/driver/report` | The safety-check overlay is `fixed inset-0 z-[60]` with **no `role=dialog`, no `aria-modal`, no focus trap**. `change-card` has the role attributes but no focus management. Neither handles `safe-area-inset`. A raw `z-[60]` sits outside any z-index scale. |
| **P1** | **PageHeader** + **DetailHeader** | organism | `organisms/page-header.tsx` | 28 files (list pages) | The 5 detail pages (vehicles, maintenance, incidents, shipments, fuel `[id]`) hand-roll `<h1 className="text-heading">` + back link + status + actions, so a `DetailHeader` (or a PageHeader `meta`/`back` slot) is missing. Section headings (`h2`/`h3`) use about 6 different recipes (`mb-2 font-semibold`, `text-body font-semibold`, `text-subtitle`…). |
| **P1** | **StatCard** / KPI / PeriodTile | molecule | `molecules/stat-card.tsx`; wrappers `reports/kpi.tsx`, `overview/period-tile.tsx`; one-offs `compliance/overview-card.tsx`, `fleet/vehicle-upkeep.tsx#Stat` | 7 files: overview, shipments, fuel, compliance, reports | `StatTone` (`ok/warn/danger/info/muted`) does not match the status `Tone` (`…/neutral`), and `info` here = **brand**, while info elsewhere = blue. The trend-delta logic is copied in `kpi` and `period-tile`, so it should become a `TrendDelta` atom. `ComplianceOverviewStat` and `vehicle-upkeep#Stat` skip StatCard. |
| **P1** | **SelectMenu** / DropdownMenu | molecule | `molecules/select-menu.tsx`, `molecules/dropdown-menu.tsx` | 15 / 7 files: tables, filters, forms, header menus | Fine as a filter control, but there is **no form Select** (Field + invalid state + placeholder). Forms fall back to chips or radios. No search for long lists (drivers, vehicles). |
| **P1** | **ChoiceChip / RadioGroup / Checkbox** | atom | `atoms/filter-chip.tsx` (`chipClass`); local `chip()` in `new-work-order-form.tsx`; `has-checked` pill labels in `work-order-controls.tsx` | Native `accent-brand` radios/checkboxes in 6 files (users, fuel x2, incidents, reports, settings); chip-pickers in maintenance (new WO, WO controls), driver maintenance-task | 3 chip recipes: `h-7 text-caption` (filter), `h-8 text-body` (new WO), `px-3/px-4 py-1.5` (WO controls). Native checkboxes and radios have no styling or focus ring. There is no Checkbox atom; `Switch` exists but is used in only 3 files. |
| **P1** | **SegmentedControl** | atom | `atoms/segmented.tsx` (class helpers, no component) | Map list/map toggle, shipments by-vehicle toggle, a few others | Only exported as class strings, so `aria-pressed` vs `aria-current` is left to each caller. It has no story yet and is not a real component. |
| **P1** | **Textarea** | atom | not extracted yet | 8 files: incidents, fuel x3, maintenance x3, driver task | 3 recipes (`rounded-lg border bg-surface px-3 py-2`, `inputClass + h-auto py-2`, driver `field`). None has a focus ring or an invalid state. |
| **P1** | **FileDropzone / FileInput** | molecule | not extracted yet | 8 files: shipments + fuel import (identical code), compliance docs, WO files, note composer, driver fuel / report / trip photo | The import dropzone is copied verbatim in `shipments/import-wizard.tsx` and `fuel/import-wizard.tsx`. Compliance and note-composer each have their own drag state. Hidden `<input type=file>` with no keyboard route in some (`className="hidden"`). |
| **P1** | **ImportWizard** (stepper + column match + preview table) | organism | `shipments/import-wizard.tsx`, `fuel/import-wizard.tsx` | `/shipments/import`, `/fuel/import` | The comments say "same steps as the shipments import". The two files (431 and 356 lines) can share one organism, with domain columns passed in. |
| **P1** | **Spinner** | atom | not extracted yet | 12 files (auth x4, driver x3, reports x2, maintenance x2, compliance) | `LoaderCircle animate-spin` with sizes sm/md/lg/16. Some have `aria-label`, some `aria-hidden`, some neither. It should become `Button loading` + `Spinner`. |
| **P1** | **Skeleton** / PageSkeleton | atom/organism | `atoms/skeleton.tsx`, `organisms/page-skeleton.tsx` | 5 / 12 files; 15 `loading.tsx` | The side panel, map, mini-map and branches loaders hand-roll `animate-pulse bg-neutral-subtle`. `motion-reduce` is applied in only 2 of about 11 pulse animations. |
| **P1** | **SidePanel** / Sheet | organism | `organisms/side-panel.tsx`, `molecules/sheet.tsx` | 6 / 5 files: maintenance board, schedule, vehicle maintenance tab, fuel; users, settings, reports | `board-panel` and `fill-panel` paste the same `<aside className="fixed inset-0 z-40 … laptop:w-…">` (one uses `--panel-w`, the other a raw `w-[420px]`). Two drawer systems (URL panel vs Sheet) have no documented rule for when to use which. |
| **P1** | **AlertDialog** / confirm | molecule | `molecules/alert-dialog.tsx` | 1 file | `wo-files.tsx` uses **`window.confirm`** (English-only browser chrome, not RTL). Cancel-shipment and other destructive actions have their own confirm UI. The dialog uses `left-1/2 -translate-x-1/2` (fine for centering, but a physical property). |
| **P1** | **DescriptionList** (label / value rows) | molecule | not extracted yet (local `Row`s in `entity-docs`, `board-panel`, `live-fleet-view`, `maintenance/[id]`, `vehicles/[id]#Specs`, `fill-panel#Details`) | 10 files with `<dl>`; vehicles, maintenance, shipments, fuel, alert-rules, map, driver fuel | At least 6 local `Row`s: `py-2.5` vs `py-1.5`, `items-center` vs not. One component with `dense`/`icon` options would cover them. |
| **P1** | **Timeline / ActivityList** | molecule | not extracted yet (`compliance/entity-docs#History`, `maintenance/board-panel` notes, `maintenance/history-text`, incident timeline) | maintenance/[id], board panel, compliance docs, incidents/[id] | The dot + rail pattern is re-drawn with raw `-start-[5px]`, `-start-[1.3rem]` and `start-[58px]` offsets. |
| **P1** | **Stepper / Progress** | molecule | `maintenance/wo-progress.tsx` (WO-specific), import wizards | maintenance/[id], board panel, imports | `wo-progress` uses raw `color-mix(…10%…)` for the current step. The import wizards have their own step markers. |
| **P1** | **Avatar** (initials) | atom | `atoms/avatar.tsx` (**0 importers**) | Thread list + thread header (`messages/thread-list#ThreadAvatar`), name menu, users | The atom exists but nobody uses it. Two hand-made initials circles (`size-9 bg-brand-subtle` vs `size-8 bg-brand-solid`). The `AvatarGroup` atom uses `-space-x-2` (not RTL-safe). |
| **P1** | **Directional icon** (back/next chevron) | atom | not extracted yet | 11 uses | 3 flip methods: `rtl:rotate-180`, `ltr:rotate-180` on `ArrowLeft`, and `rtl:-scale-x-100`. The effect is correct today, but this is easy to get wrong. A `<DirIcon dir="forward/back">` would fix it. |
| **P1** | **Tooltip / InfoTip** | molecule | `atoms/tooltip.tsx`, `molecules/info-tip.tsx` | 5 / 5 files | About 81 native `title=` attributes are used as tooltips (not keyboard- or touch-reachable, browser-styled). |
| **P1** | **Driver BottomNav** + mobile shell | organism | `driver/bottom-nav.tsx`, `driver/(app)/layout.tsx` | all `/driver/*` | No `env(safe-area-inset-bottom)` anywhere in the repo (iPhone home bar). No focus ring. Raw hex `#115266` theme-color in `driver/layout.tsx`. |
| **P1** | **Office Sidebar / AppShell** | organism | `organisms/sidebar.tsx` (723 lines, shadcn), `layout/office-sidebar.tsx`, `organisms/header-actions.tsx`, `layout/notification-bell.tsx`, `layout/name-menu.tsx` | all office routes | Count badges hand-made (2 recipes, see Badge). The bell dot and count use raw `-end-1 -top-1`. |
| **P1** | **Pagination** | molecule | `molecules/pagination.tsx` | via DataTable (10 list pages) | OK. Needs a story and RTL check only. |
| **P2** | **PlateNumber** | atom | `atoms/plate-number.tsx` | 24 files | Healthy. Needs a story with ar/en and small/large sizes. `maintenance/page#CardPlate` wraps it locally. |
| **P2** | **Figure** (numerals) | atom | `atoms/figure.tsx` | 3 files | Should be used wherever numbers render. Most pages call `formatNumber` directly. |
| **P2** | **LinkPending / LivePulse / ParentLink** | atom | `atoms/link-pending.tsx`, `layout/live-pulse.tsx`, `atoms/parent-link.tsx` | Nav, overview, map | `overview/page.tsx` hand-makes its own "Live" pulse pill as well as `LivePulse`. |
| **P2** | **Switch** | atom | `atoms/switch.tsx` | 3 files: settings/notifications, alert rules | Track height is a raw `h-[18px]` instead of a size token. |
| **P2** | **Charts** (ChartCard, StatusBar, report charts) | organism | `molecules/chart.tsx`, `reports/charts.tsx`, `reports/report-chart.tsx`, `overview/overview-charts.tsx`, local `overview#ChartCard`, `#StatusBar` | overview, reports, builder | RTL axis flipping is done twice (overview + reports). `ChartCard`/`StatusBar` are page-local. |
| **P2** | **Map** (FleetMap, MiniMap, FillMap) | organism | `map/*`, `overview/mini-map*`, `fuel/fill-map.tsx`, `settings/depot-picker.tsx` | map, overview, fuel, branches | Three lazy loaders with the same skeleton. Map-specific; story with mock data only. |
| **P2** | **Message thread / Composer** | organism | `messages/*`, `fuel/fill-panel#Chat` | messages, driver messages, fuel incident chat | The fuel panel chat re-implements a thread header. |
| **P2** | **Domain cards** (WoCard, ShipmentRow, Score, EmergencyBanner, MaintenanceTask, TripButton, PIN pad) | organism | `maintenance/page#WoCard`, `shipments/shipment-row`, `drivers/score`, `incidents/emergency-banner`, `driver/*` | 1–3 routes each | Page-specific. Rebuild them on the atoms above, and story them after the atoms. |
| **P2** | **Landing** | — | `landing/*` (about 1,100 lines, own `landing.css`) | `/` | Uses non-token type (`text-4xl`, `text-[3.4rem]`), `left-*`/`-translate-x`, `text-white`. Keep it out of the DS on purpose or tokenize it later. |

## 3. Duplicates and one-offs to consolidate

| What | Into |
|---|---|
| About 20 hand-made driver `<button>`s (`trip-button`, `pin-sign-in`, `pin-reset`, `fuel-log`, `report-flow`, `maintenance-task`, `cant-deliver`, `safety-check`, `me` page) | `Button` + a new `size="touch"` (h-14) and `variant="success"` / `"danger"`; `loading` prop |
| `h-11` override on 4 auth submit buttons; 12 `LoaderCircle animate-spin` | `Button size="lg"` fixed at the token height + `Button loading` / `Spinner` |
| `inputClass` (14 files), auth `h-11` inputs (4), driver `field`, raw inputs in shipment-form / inline-fields / import mapping | One `Input` (sizes `md`/`lg`/`touch`, `invalid`, `startIcon`/`endIcon`); delete `inputClass` |
| 3 textarea recipes | `Textarea` atom (same tokens as Input) |
| `settings/field#Field` + `new-work-order-form#Field` + hand-made auth/driver labels | `Field` molecule in `molecules/`, wiring `aria-describedby`; `FieldGroup` (fieldset/legend) for chips and radios |
| About 27 inline `bg-*-solid/10` banners + `FormStatus` | `Alert` (tone, icon, title, action, `role`) using `*-subtle` tokens |
| Count pills (sidebar, bell, maintenance tab, incidents tab, board column) + `Badge` variants | `StatusBadge` gets a `count` / `dot` option, or a `CountBadge` atom; drop or alias `Badge` to the same `Tone` set |
| `StatTone` ≠ `Tone`; `TrendDelta` copied in `kpi` + `period-tile`; `ComplianceOverviewStat`; `vehicle-upkeep#Stat` | `StatCard` on the shared `Tone` + `TrendDelta` atom |
| 7 underline-tab copies + `entity-docs` tablist | `Tabs` (link mode with `aria-current`, button mode with `role=tab`) + `count` slot + focus ring |
| `NoAccess`, `NotFoundState`, `PageError` + about 6 inline dashed empties | `EmptyState` (icon, title, body, action, tone) with three presets |
| 6 local `Row`s / `Specs` / `Details` | `DescriptionList` |
| Detail-page `<h1>` headers (5 pages) + about 6 h2 recipes | `PageHeader` with `back`/`status`/`meta` slots (or `DetailHeader`) + `SectionHeader` |
| 23 raw `<table>` + per-page `[&>th]`/`[&>td]` paddings + `text-end!` | `atoms/table.tsx` (`Table`, `Th align="end" numeric`, `Td`) used inside `DataTable`; add `loading`/`empty`/`error` slots |
| `chipClass`, local `chip()` (new WO), `has-checked` pills (WO controls), driver ok/fail tiles | `ChoiceChip` (button or radio-input mode) |
| Native `accent-brand` checkboxes and radios (6 files) | `Checkbox` + `RadioGroup` atoms |
| Duplicated dropzone (shipments + fuel import), compliance and note-composer drag states | `FileDropzone` molecule; then one `ImportWizard` organism |
| `board-panel` + `fill-panel` `<aside fixed inset-0 …>` | `PanelShell` owns the aside (width via `--panel-w` only) |
| `window.confirm` in `wo-files` + ad-hoc confirms | `AlertDialog` (`ConfirmDialog` preset) |
| `ThreadAvatar`, name-menu initials circle | `Avatar` atom (already exists, unused); fix `AvatarGroup` `-space-x` with a logical gap |
| Mixed `rtl:rotate-180` / `ltr:rotate-180` / `rtl:-scale-x-100` | `DirIcon` (or one `rtl:-scale-x-100` rule documented) |
| Hand-made `animate-pulse` loaders (side panel, 3 map loaders) | `Skeleton`, with `motion-reduce` built in |
| Safety-check / change-card full-screen overlays | `FullscreenDialog` (driver) with role, focus trap, safe-area |
| About 81 `title=` tooltips | `Tooltip` / `InfoTip` where the hint matters |

## 4. Suggested Storybook build order (max 20)

| # | Story | Level | Why first |
|---|---|---|---|
| 1 | Button (all variants, sizes incl. `touch`, `loading`, icon-only, disabled, RTL) | atom | P0; 59 files, plus the driver app needs it |
| 2 | Spinner | atom | Needed by Button `loading` |
| 3 | Input (md / lg / touch, icons, invalid, disabled, readOnly) | atom | P0; 4 competing looks |
| 4 | Textarea | atom | Same tokens as Input |
| 5 | Checkbox + RadioGroup | atom | Replace native `accent-brand` |
| 6 | ChoiceChip + FilterChip | atom | 3 chip recipes |
| 7 | StatusBadge (5 tones, dot, count) + Badge alias | atom | P0; 25 files + hand-made pills |
| 8 | Card / Surface (sizes, interactive, driver radius) | atom | P0; 60 raw copies |
| 9 | Table (Th/Td, numeric alignment, dense) | atom | P0; 23 raw tables |
| 10 | Skeleton (reduced-motion) | atom | Used by every loading state |
| 11 | Avatar + PlateNumber + DirIcon | atoms | Small, unused or inconsistent; quick wins |
| 12 | Field + FieldGroup | molecule | P0; wires labels and errors for 3–6 |
| 13 | Alert / Callout (4 tones, with action) | molecule | P0; 27 copies |
| 14 | EmptyState (+ NoAccess, NotFound, PageError presets) | molecule | P0; 30+ uses |
| 15 | Tabs (link + button mode, counts) | molecule | P0; 7 copies, no focus ring |
| 16 | StatCard + TrendDelta (shared Tone) | molecule | P1; overview, reports, lists |
| 17 | SelectMenu + form Select, SegmentedControl | molecule | P1; filters + forms |
| 18 | DescriptionList + Timeline | molecule | P1; every detail page |
| 19 | DataTable (filters, empty/loading/error, pagination) | organism | Combines 9, 14, 17 |
| 20 | PageHeader / DetailHeader, then SidePanel + AlertDialog + driver FullscreenDialog | organism | Page frame; fixes the dialog a11y gaps |

Next wave (after these 20): FileDropzone → ImportWizard, Sidebar/AppShell, BottomNav (safe-area), Charts, Map, message thread, domain cards.
