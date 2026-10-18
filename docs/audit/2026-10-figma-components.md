# Masar DS — Figma components vs code (read-only audit, 2026-10-19)

**Sources:** Figma `MxGb4AJrLqp2iw87yhY3Yt` read with the official Figma MCP (`get_metadata`, `get_variable_defs`; it worked and needed no extra sign-in). Code: `src/components/**` on branch `ds/components`, including the **uncommitted** move of `ui/`, `fleet/` and `layout/` into `atoms/`, `molecules/` and `organisms/`. Nothing was written anywhere.

> **Big finding: the component pages are still in Figma.** If you list pages without a node ID, you only get the 3 pages that are loaded (Cover, 07 Iconography, 19 Logo Mark). That is why `docs/audit/design-system.md` §1.2 says "only 3 pages, no UI components". That is **wrong**. Asking for each page ID directly (10:2 … 10:51) shows the full file: every component page is there and untouched since v1.5.

## 1. Atomic page structure in Figma now

The page IDs run from 10:2 to 10:51 in order. Foundations 01–06 sit at 10:3–10:9; I didn't open those. Every component page uses the same doc frame: Header → Variants → extras → Anatomy → Usage → Tokens & code.

| Page (id) | Set (id) | Variants | Key properties |
|---|---|---|---|
| **——— Atoms ———** (10:11) | | | |
| 10 Button (10:12) | Button (22:866) | 96 | Variant default/secondary/outline/ghost/destructive/link × Size xs/sm/default/lg × State Default/Hover/Focus/Disabled |
| | Driver Action Button (84:2829) | 12 | Variant Success/Emergency/Inverse × Size default/lg × State Default/Disabled |
| 11 Icon Button (10:13) | Icon Button (24:74) | 24 | Variant Ghost/Outline × Size sm/md/lg × State ×4 |
| 12 SOS Button (10:14) | SOS Button (26:18) | 2 | State Default/Focus |
| 13 Status Badge (10:15) | Status Badge (27:32) + Count Badge (27:33, single) | 5 + 1 | Tone ok/info/warn/danger/neutral |
| 14 Plate Number (10:16) | Plate Number (29:24) | 2 | Size Default/Large |
| 15 Input (10:17) | Input (31:98) | 16 | State Default/Focus/Invalid/Disabled × Content Placeholder/Filled × Direction |
| 16 Select (10:18) | Select (32:34) | 4 | State Default/Active/Focus/Disabled |
| 17 Skeleton (10:19) | Skeleton (33:7) | 5 | Shape Line/Title/Control/Pill/Block |
| 18 Movement Indicator (10:20) | Movement Indicator (34:38) | 12 | Movement moving/idle/stopped/offline × Type Dot/Marker/Marker selected |
| 19 Logo Mark (10:21) | Logo Mark (35:17) | 2 | Type Mark/Lockup |
| 20 Tooltip (10:22) | Tooltip (36:11) | 3 | Side Top/Left/Right |
| 21 Keypad Key (10:23) | Keypad Key (37:12) + PIN Dot (37:15) | 4 + 2 | Type Digit/Delete × State Default/Pressed; PIN Dot Empty/Filled |
| **——— Molecules ———** (10:24) | | | |
| 30 Field (10:25) | Field (40:46) | 4 | State Default/Error × Direction |
| 31 Filter Bar (10:26) | Filter Bar (41:104) + Filter Chip (41:126) | 4 + 2 | State Default/Filtered × Direction; Chip Active true/false |
| 32 Pagination (10:27) | Pagination (42:112) | 6 | Position First/Middle/Last × Direction |
| 33 Card (10:28) | Card (43:72) + _Slot (43:2, single) | 4 + 1 | Size default/sm × Direction |
| 34 KPI Card (10:29) | KPI Card (44:20) | 6 | Tone neutral/warn/danger × Direction |
| 35 Inline Alert (10:30) | Inline Alert (45:66) | 8 | Tone info/danger/ok/warn × Direction |
| 36 Toast (10:31) | Toast (47:18) | 4 | Tone success/error × Direction |
| 37 Sidebar Item (10:32) | Sidebar Item (48:74) + Sidebar Group Label (48:79) | 16 + 2 | State Default/Hover/Focus/Active × Collapsed × Direction |
| 38 Timeline Item (10:33) | Timeline Item (49:86) | 12 | Kind Opened/Update/Resolved × Position Middle/Last × Direction |
| 39 Work-order Stepper (10:34) | Work-order Stepper (50:119) + Stepper Step (50:8) | 10 + 3 | Current open/assigned/in_progress/completed/closed × Direction; Step Done/Current/Upcoming |
| 40 Page Header (10:35) | Page Header (51:72) | 4 | Type List/Detail × Direction |
| 41 Empty & Error State (10:36) | Empty & Error State (53:35) | 3 | Type Not found/Error/No results |
| 42 Bottom Nav Item (10:37) | Bottom Nav Item (54:22) | 4 | Tone Default/Danger × Active |
| 43 Report Tile (10:38) | Report Tile (55:26) | 6 | Tone Default/Danger/Success × Shape Square/Wide |
| 44 Trip List Item (10:39) | Trip List Item (56:40) | 6 | State Next/Now/Done × Direction |
| 45 Message Card (10:40) | Message Card (57:30) | 4 | State Pending/Acknowledged × Direction |
| **——— Organisms ———** (10:41) | | | |
| 50 Office Sidebar (10:42) | Office Sidebar (58:511) | 4 | Collapsed × Direction |
| 51 Top Bar (10:43) | Top Bar (59:35) | 2 | Direction |
| 52 Data Table (10:44) | Table Header Row (60:58) · Vehicle Row (60:183) · Trip Row (60:280) | 4 · 4 · 4 | Table Vehicles/Trips; State Default/Hover; Assignment Assigned/Unassigned (all × Direction) |
| 53 Auth Card (10:45) | Auth Card (62:344) | 6 | State Default/Error/Loading × Direction |
| 54 Page Skeleton (10:46) | Page Skeleton (63:73) | 3 | Type Dashboard/List/Detail |
| 55 Driver Header (10:47) | Driver Header (64:16) | 2 | Direction |
| 56 Driver Bottom Nav (10:48) | Driver Bottom Nav (65:198) | 8 | Active Today/Report/Messages/Me × Direction |
| 57 PIN Keypad (10:49) | PIN Keypad (66:449) | 8 | State Empty/Partial/Complete/Error × Direction |
| 58 Now Trip Card (10:50) | Now Trip Card (67:74) + My Vehicle Card (67:105) | 4 + 2 | Status Assigned/In progress × Direction |
| 59 Change Card (10:51) | Change Card (69:3, single) | 1 | — |

**Totals:** 44 sets (atoms 14 · molecules 18 · organisms 12) with **348 variants** (189 · 108 · 51). There are also 3 single components (Count Badge, _Slot, Change Card) and 60 icons (07 Iconography, page 10:10). This matches the Cover's "348 variants". The old "394 variants" figure was from before Button went from 144 to 96 variants.

## 2. Figma component → code, with status

Every Figma component has the **token drift** described in §5. The table lists only what drifted *beyond* that.

| Figma | Level | Code | Status |
|---|---|---|---|
| Button | atom | `atoms/button.tsx` | **Matches** the variant and size names. Drifted: code also has `icon / icon-xs / icon-sm / icon-lg` sizes for every variant, which Figma splits off into Icon Button. Code labels use `text-body-strong`; Figma uses `Label/Control` |
| Driver Action Button | atom | none (styled by hand in `driver/trip-button.tsx` and others) | **Figma only** |
| Icon Button | atom | `atoms/button.tsx` `size="icon*"` | **Drifted**: Figma has a separate set with 2 variants and sizes sm/md/lg; code has all 6 variants with sizes icon-xs/sm/default/lg |
| SOS Button | atom | `SosButton` in `driver/safety-check.tsx` | Matches |
| Status Badge | atom | `atoms/status-badge.tsx` | Matches the prop (`tone` ok/info/warn/danger/neutral). Drifted: the code classes are now `success/warning` (`bg-success-subtle`), while Figma binds `--status-ok-*` |
| Count Badge | atom | `SidebarMenuBadge` / `layout/notification-bell.tsx` | Drifted: there is no standalone code component |
| Plate Number | atom | `atoms/plate-number.tsx` | **Drifted**: code reads the component tokens `--plate-bg/border/text/divider` (`components/plate.css`) and has no Size prop; Figma uses `fixed/*` with Default/Large |
| Input | atom | `atoms/input.tsx` | Matches the anatomy. Drifted: code has no Content/Direction props (Figma variant-only). Text is `text-body-large`, with `text-body` from tablet up |
| Select | atom | `molecules/select-menu.tsx` (`SelectMenu`) | **Drifted**: code is a trigger with a menu; Figma has only the trigger, and its State=Active has no open-menu anatomy |
| Skeleton | atom | `atoms/skeleton.tsx` | Matches (code is a single primitive; the shapes come from className) |
| Movement Indicator | atom | `fleet/movement.tsx` (tone and icon maps) + markers in `map/fleet-map.tsx` | **Drifted**: markers now use `components/map-marker.css` tokens; Figma doesn't have them |
| Logo Mark | atom | `brand/logo.tsx` (`LogoMark`, `Logo`) | **Drifted**: the Figma gradient is 3 hard-coded hex values (#00655c / #0f9d8f / #0ea5c6); code uses the brand ramp (`text-brand-50`) |
| Tooltip | atom | `atoms/tooltip.tsx` | **Drifted**: code sides are top (default), bottom and inline-start/end; Figma has no Bottom and uses physical Left/Right |
| Keypad Key, PIN Dot | atom | inside `driver/pin-sign-in.tsx` | Figma only as components (inline in code) |
| Field | molecule | `settings/field.tsx` (settings only) | **Drifted**: there is no general FormField in code yet (audit item 1) |
| Filter Bar | molecule | none (filter rows inline per page) | **Figma only** |
| Filter Chip | molecule page | `atoms/filter-chip.tsx` (`active`) | Matches |
| Pagination | molecule | `molecules/pagination.tsx` | **Drifted**: code adds a page-size picker (`SelectMenu`) and range text, and uses Button `icon-sm` |
| Card (+ _Slot) | molecule | `atoms/card.tsx` (`size` default/sm) | Matches the props (Direction is Figma-only). Drifted: code is `rounded-xl bg-surface shadow-surface ring-thin` |
| KPI Card | molecule | `molecules/stat-card.tsx` (`StatCard`), `reports/kpi.tsx`, `overview/period-tile.tsx` | **Drifted**: code tones are ok/warn/danger/info/**muted**; Figma has only neutral/warn/danger. Code also has an icon tile and an InfoTip, and the name differs |
| Inline Alert | molecule | none (inline `role="alert"` in forms) | **Figma only** |
| Toast | molecule | `layout/app-toaster.tsx` (Sonner) | Matches loosely: Sonner also has info/warning, which Figma lacks |
| Sidebar Item + Group Label | molecule | `organisms/sidebar.tsx` (`SidebarMenuButton`, `SidebarGroupLabel`) | Matches |
| Timeline Item | molecule | inline in `app/[lang]/(office)/incidents/[id]/page.tsx`, `maintenance/wo-phase2.tsx` (`WoTimelineRows`) | Figma only as a component |
| Work-order Stepper + Step | molecule | `maintenance/wo-progress.tsx` | **Drifted**: code has 6 steps (adds **`repairing`**); Figma has 5 |
| Page Header | molecule | `organisms/page-header.tsx` | Matches the anatomy. The levels disagree (§4) |
| Empty & Error State | molecule | `molecules/not-found-state.tsx`, `page-error.tsx`, `no-access.tsx` | **Drifted**: there is no **No access** variant; "No results" has no code component |
| Bottom Nav Item | molecule | inside `driver/bottom-nav.tsx` | Matches (inline) |
| Report Tile | molecule | inside `driver/report-flow.tsx` | Matches (inline) |
| Trip List Item | molecule | inline in `app/[lang]/driver/(app)/page.tsx` | Figma only as a component |
| Message Card | molecule | inline in `app/[lang]/driver/(app)/messages/page.tsx` | Figma only as a component |
| Office Sidebar | organism | `layout/office-sidebar.tsx` | Matches. Code `layout/` hasn't moved to `organisms/` yet |
| Top Bar | organism | the `<header>` in `app/[lang]/(office)/layout.tsx` + `organisms/header-actions.tsx` | **Drifted**: code is `h-11` (44px); Figma is 48px |
| Table Header Row / Vehicle Row / Trip Row | organism | `organisms/data-table.tsx` + `atoms/table.tsx` | **Drifted**: Figma has fixed domain rows; code has a generic column-driven DataTable |
| Auth Card | organism | `auth/auth-shell.tsx` + `sign-in-form.tsx` and others | Matches |
| Page Skeleton | organism | `organisms/page-skeleton.tsx` (`PageSkeleton`, `ListSkeleton`, `DetailSkeleton`) | Matches |
| Driver Header | organism | `<header>` + `SosButton` in `app/[lang]/driver/(app)/layout.tsx` | Matches (inline) |
| Driver Bottom Nav | organism | `driver/bottom-nav.tsx` | Matches (today/report/messages/me) |
| PIN Keypad | organism | `driver/pin-sign-in.tsx` | Matches |
| Now Trip Card / My Vehicle Card | organism | inline in `app/[lang]/driver/(app)/page.tsx` + `driver/trip-button.tsx` | Figma only as components |
| Change Card | organism | `driver/change-card.tsx` | Matches |

## 3. Code components with no Figma counterpart

| Code folder | Components |
|---|---|
| `atoms/` | avatar, badge (generic shadcn: default/secondary/destructive/outline/ghost/link), figure, link-pending, parent-link, scroll-area, segmented, separator, switch, table |
| `molecules/` | alert-dialog, chart, dropdown-menu, info-tip, sheet, no-access, the select-menu popup list |
| `organisms/` | side-panel, header-actions |
| `driver/` | safety-check ("Are you OK?" screen), cant-deliver, fuel-log, maintenance-task, pin-reset, report-flow (the whole flow) |
| `layout/` | notification-bell, name-menu, live-pulse, demo-controls, sidebar-auto-collapse |
| `incidents/` | emergency-banner, assign-incident, incident-actions |
| Domain panels | map/fleet-map + live-fleet-view, fuel/fill-map + verdict-form + import-wizard, maintenance/board-panel, note-composer, wo-files, service-due-list, messages/composer, inbox, thread-list (DriverAvatar), reports/charts, period-bar, download-menu, saved-list, report-filters, overview/mini-map, compliance/overview-card, drivers/score, settings/settings-nav, branches, workshops, shipments/shipment-row, assign-picker, import-wizard, users/user-sheets |

## 4. Level disagreements

| Component | Figma | Better fit | Why |
|---|---|---|---|
| Select | atom | molecule (as code has it) | Code ships a trigger with a popup list. Only a bare trigger would be an atom |
| Filter Chip | inside the Filter Bar molecule page | atom (as code has it) | It is one control that is reused outside the bar |
| Card | molecule | atom (as code has it) | It is a slot container with no meaning of its own |
| Page Header | molecule | organism (as code has it) | It combines title, back link, status and an actions area |
| Table rows (Vehicle Row, Trip Row, Header Row) | organism | molecule rows inside a Data Table organism | A row is a fixed group of cells. The table is the organism |
| Page Skeleton | organism | template | It lays out a whole page, not one section |
| Change Card | organism | template / screen | It is a full-screen driver takeover |
| Icon Button | its own atom set | a size of Button | Code treats it as `Button size="icon*"` |
| Count Badge | single on the Status Badge page | its own atom | It is a different shape and job (a number, not a status) |

## 5. What Figma needs to catch up (no fixes)

1. **Rebind every color to the new names.** Figma's code syntax is still shadcn (`--primary`, `--primary-hover`, `--background`, `--foreground`, `--muted(-foreground)`, `--border`, `--card`, `--secondary`, `--destructive(-subtle/-hover)`). The new names are `--color-bg-*` / `--color-text-*` / `--color-border-*` / `--color-icon-*`.
2. **Status names:** `--status-ok/warn/...` becomes `success / warning / danger / info / neutral`. The `tone` prop stays ok/warn.
3. **Values are stale:** Figma primary is #00655c; code is the brand ramp (#10687f per the audit). The neutrals (#0a0a0a, #737373, #e5e5e5) are shadcn defaults.
4. **Dimension:** the `calc(var(--spacing) * n)` and `--radius-*` bindings become `--spacing-*`, `--border-radius-*` and `--border-width-*` (thin/medium/thick). Icon sizes become `icon-size` xs–xl.
5. **Responsive:** Desktop/Mobile becomes **Desktop / Tablet / Mobile**. Rename or remap the `--control-*` tokens.
6. **Typography:** the 25 styles (`Label/Control`, `Body/Base Strong`, `Caption/Medium`, `Mono/Caption`, `Heading/Page` …) become 9: text-display, heading, title, subtitle, body-large, body, body-strong, label, caption. The 5 script modes become **Arabic / English**. Figma still uses the Noto Sans Arabic stand-in.
7. **Elevation:** the Shadow XS–LG effect styles become shadow-surface, surface-hover, control, raised and modal, in Light and Dark sets. Focus/Ring is now an outline (`--focus-width` / `--focus-offset`) rather than a shadow.
8. **Primitives:** `color/*` becomes `colors/*` with brand/neutral 12-step ramps. Add the component tokens `plate/*` and `map-marker/*`.
9. **Missing variants:** Work-order Stepper `repairing`; KPI tones ok/info (`muted` in code, not `neutral`); Empty State **No access**; Tooltip **Bottom** with logical inline-start/end sides; Button icon sizes; Toast info/warning.
10. **Hard-coded values to bind:** the Logo Mark gradient hex values; the Top Bar height (48 vs 44).
11. **Structure:** match code's new `atoms/` `molecules/` `organisms/` folders (and the level fixes in §4). Then do Code Connect (still not done) and publish as a library.
12. **Correct `docs/audit/design-system.md` §1.2:** "only 3 pages / no components" came from the lazy page listing and is wrong.
