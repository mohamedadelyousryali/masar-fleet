# UX audit: Masar Fleet

Date: 2026-10-14 · Branch: main · Scope: every office page (26 + 5 detail pages) at 1440 and 390, in Arabic and English (124 page loads), the driver app at 390 (login, Today, Report, Messages, Me, Fuel, Forgot PIN), and landings and sidebars for all 5 office roles.
Method: Playwright with axe-core (WCAG 2.2 AA) and DOM checks (overflow, targets, h1, title, Latin text in Arabic, tab order), screenshots, then a code read against `docs/ux/*.md` and `docs/design-system/README.md`.
Not judged: the blank map (the sandbox blocks the OpenFreeMap tiles) and the Next dev "Issue" badge.

Overall, the base is strong. RTL is correct everywhere: no page overflows horizontally at 390. axe finds only 2 rule types across 124 loads. The Arabic copy is natural and Arabic plurals use ICU. The remaining debt sits in four places: phone layouts for dense office pages, consistency between the sidebar badges and what the pages show, keyboard and screen-reader basics, and a handful of one-off patterns.

---

## 1. Top 10 issues (ranked by user impact)

### 1. The office is not usable on a phone for its core lists and the incident page (P1 · M)
- **Where:**
  - `src/components/data-table/*` and `src/app/[lang]/(office)/incidents/page.tsx` (hand-rolled `<table>`)
  - `src/app/[lang]/(office)/incidents/[id]/page.tsx`
  - `StatCard` grids on overview, compliance, reports and fuel
- **Evidence (390, ar), lists:**
  - Shipments truncates the customer name to 3 letters ("صيـ…"). The window, weight and **Choose** cells sit off-screen.
  - Incidents squeezes "What happened" to one word per line. Team, Assignee and Status sit off-screen.
  - Users hides Role, Status and the row actions off-screen.
  - Fuel hides Reason and Status, which are the two columns that matter.
- **Evidence (390, ar), tiles:**
  - Tiles stack one per row: compliance spends ~370 px on 3 numbers, and reports spends ~4 screens before the first chart.
  - Shipments uses a 2-column tile grid on mobile, so tile layout is inconsistent between pages.
- **Evidence (390, ar), incident page:**
  - The cards are wider than the viewport and are clipped on the left: "What the system saw" and the timeline are cut.
  - The **Next step** panel (Assign / Take, the only actions) comes *after* the full timeline.
- **Fix:**
  - Give `DataTable` a `mobile="cards"` mode. Each column gets a `priority` (1 = always shown), and rows below `md` render as 2–3-line cards: ID + status on top, the primary text, then a meta line.
  - Move Incidents onto `DataTable`.
  - On mobile, `StatCard` grids are always 2 columns with a compact variant.
  - On detail pages below `lg`, render the action column first and fix the `min-w-0` on the card grid.

### 2. Sidebar badges don't match the pages, and they are all red (P1 · M)
- **Where:** `src/db/queries/attention.ts` (badge rules) and `src/components/layout/office-sidebar.tsx:170` (`bg-danger` for every badge).
- **Evidence (admin):**
  - **Fuel:** the page shows "Needs attention 3", but the sidebar shows no badge. The badge counts checks with no verdict (`attention.ts:66-69,156`); the page counts flagged fills.
  - **Compliance:** the badge says 10, but the page says 1 vehicle and 2 drivers are non-compliant. The badge also counts documents expiring soon (`:126-144`).
  - **Incidents:** the badge says 2, but the "Active" tab says 5. Fuel anomalies are excluded from the badge (`:86`).
  - **Maintenance role:** its "10" includes `quote_pending`, which that role cannot answer (`QUOTE_APPROVERS`).
  - A red "10" on three items at once trains people to ignore red.
- **Fix:**
  - One definition per module: the badge equals the count of that page's own "needs attention" filter, and clicking it opens that filtered view.
  - Count per role: show only items the viewer can act on.
  - Colour by urgency: `danger` only for blocked or overdue items, neutral or primary tint otherwise.
  - Add a tooltip saying what is counted ("3 checks waiting for a verdict").

### 3. The Incidents list can't be triaged (P1 · M)
- **Where:** `src/app/[lang]/(office)/incidents/page.tsx`.
- **Evidence:**
  - Hand-rolled table with no search and no filters (severity, team, unassigned, type).
  - No "time left" column and no sort by deadline. The list sorts by severity, then by newest, while the job is "what breaches first".
  - The query is capped at 200 rows with no paging.
  - "Active" shows every team's incidents, so Maintenance lands on Ops's fuel anomalies (verified as `maintenance@`).
  - The tabs are links with no tab semantics.
  - Each row has 2 links to the same incident, which doubles the tab stops.
- **Fix:**
  - Move the page onto `DataTable` and `FilterChip`, with filters for severity, team ("My team" as the default for single-team roles) and Unassigned.
  - Add a time-left column with the SLA colour, sorted by deadline by default.
  - Make the whole row one link.
  - Bring "Mine = assigned to me" in line with `docs/ux/incidents.md:229`.

### 4. Every page has the same browser title (P1 · S)
- **Where:** root metadata. No office page sets `generateMetadata`.
- **Evidence:**
  - All 62 office URLs are titled "Masar · Fleet operations for Saudi businesses".
  - Dispatchers keep 3–5 tabs open (shipment, incident, messages) and can't tell them apart. Browser history and screen readers announce the same title on every navigation (WCAG 2.4.2).
  - The visible h1 is a 14 px portal (`HeaderTitle`) that is absent from the SSR HTML.
  - Every settings sub-page's h1 is "Settings", and the maintenance schedule's h1 is "Maintenance".
- **Fix:**
  - Use `generateMetadata` per route: `"{entity or page} · مسار"`, for example `SH-5249 · الشحنات · مسار`.
  - Settings sub-pages and the schedule get their own h1 (or an h2 the header names).

### 5. Keyboard and screen-reader basics are missing (P1 · S)
- **Where:**
  - `src/app/[lang]/(office)/layout.tsx`
  - `src/components/ui/sidebar.tsx:275,287,290`
  - `src/components/shipments/shipment-row.tsx`
- **Evidence:**
  - There is no skip link. A keyboard user tabs through 9–12 stops (sidebar, account, toggle, bell) before reaching content on every page.
  - The sidebar trigger is labelled "Toggle Sidebar" in English on every Arabic page (62/62).
  - A shipments row has 5 tab stops: the SH link, three inline-edit buttons and Choose. A 20-row page is about 100 stops.
  - The scrollable regions (reports tabs, settings tables at 390) are not focusable (axe `scrollable-region-focusable`, 6 hits).
- **Fix:**
  - Add a "تخطَّ إلى المحتوى" skip link targeting `<main id="content">`.
  - Localize the trigger label via the dictionary.
  - Make the row one tab stop. Inline edit opens on Enter or F2 on the focused cell, or use a roving tabindex.
  - Add `tabIndex={0}` and `role="region"` with an aria-label to the scroll containers.

### 6. Important reasons are hidden in hover-only tooltips, and the info buttons are 14 px (P1 · S)
- **Where:**
  - `shipment-row.tsx:214`: "No route fits" exists only in `title`.
  - `shipment-row.tsx:130,154`: the full customer name and route exist only in `title`.
  - `compliance/page.tsx:422-429`: the TGA rule is a Tooltip on a span that can't receive focus.
  - The `InfoTip` "i" buttons are 14×14: 4 on Fuel, 8 on Reports, plus the "Workshop day" button on the schedule.
- **Evidence:**
  - On touch and with assistive tech, the dispatcher sees a Choose button with no reason it can't be auto-assigned.
  - The InfoTip buttons fail WCAG 2.5.8 (24 px minimum target).
  - `docs/ux/shipments.md:101` says "the reason is in the tooltip". I think that decision is wrong for a reason that changes the dispatcher's next action.
- **Fix:**
  - Render the reason as secondary text under the button ("لا مسار مناسب" or "أقرب مركبة: ١٢ كم").
  - Give `InfoTip` a 24×24 hit area (padding, not a bigger icon) and make it open on tap and Enter.
  - Make the deadline span a focusable `InfoTip`.

### 7. Contrast failures in recurring components (P1 · S)
- **Evidence (axe, 14 nodes):**
  - The maintenance "Preventive" tab count badge: `#f5ae39` on `#f9efdf` = **1.67:1** (maintenance and schedule, both languages).
  - The StatCard unit suffix (`text-[0.6em] opacity-75`, e.g. "٪" on Compliance) = 3.4:1.
  - Overview spend chips (`opacity-75 tabular-nums`) = 3.2–3.37:1.
  - Messages list timestamps `#82868e` = 3.65:1 (11 nodes per page).
- **Fix:**
  - Never use `opacity-*` on text. Use `text-muted-foreground`, which `identity.md` tunes to 4.5:1.
  - Warning count badges use `--warning-text` on the 15% tint, per `identity.md:167`.
  - Lint for `opacity-` on text classes.

### 8. Driver sign-in: PIN progress is silent and the secondary actions are small (P1 · S)
- **Where:** `src/app/[lang]/driver/login/pin-sign-in.tsx` and the driver layout bottom nav.
- **Evidence:**
  - The PIN-dots `div` carries `aria-label` and `aria-live` but no role (axe `aria-prohibited-attr`), so screen-reader users get no "2 of 4" feedback.
  - "Forgot PIN" is 65×20, the demo `<summary>` is 24 px tall, and the language links are 42 px tall. All are below 44 px on a page used one-handed in a cab.
  - The bottom nav has no `env(safe-area-inset-bottom)`, so it sits under the iPhone home bar.
  - Fuel is reachable only from a button on Today.
- **Fix:**
  - Give the dots `role="status"` with the text "أُدخل ٢ من ٤".
  - Make the secondary links at least 44 px tall with padding.
  - Add `pb-[env(safe-area-inset-bottom)]` to the nav.
- **Keep:** the rest of the driver app scored 0 axe violations and 0 small targets.

### 9. Mixed numerals and currency in Arabic (P2 · S)
- **Where:** `src/i18n/dictionaries/ar.json` and `src/i18n/compliance-dictionary.ts:216`.
- **Evidence:**
  - Intl-formatted values are Arabic-Indic (١٢٤), but hard-coded strings use Latin digits:
    - "آخر 7 أيام" (`fuel.periods.7`, shown right next to "آخر ١٢ أسبوعًا" on Reports)
    - "الضريبة (15%)"
    - "08:00–17:00" (`incidents.slaPaused`)
    - "بنزين 91/95"
    - "مهلة هيئة النقل: 27 فبراير 2027", a hard-coded date beside "متبقٍّ ١٣٦ يومًا"
  - Currency is "ريال" on Fuel and Overview but "ر.س." on Reports.
- **Fix:**
  - Pass every number and date through ICU or Intl (`{n, number}`, `{d, date}`).
  - Use one `formatSAR()` with one decided label: "ر.س." in tables and charts, "ريال" in sentences, or one of them everywhere.
  - Add a CI check for `[0-9]` in ar strings outside placeholders and examples such as phone formats.

### 10. Maintenance board: columns clipped even at desktop width (P2 · M)
- **Where:** `src/app/[lang]/(office)/maintenance/*` (board on the Current tab).
- **Evidence:**
  - At 1440 the 5th column ("قيد الإصلاح") is cut off at the left edge, with no visible scroll affordance.
  - At 390 the first visible column is the empty "New reports" column, filling a whole screen with "لا توجد بلاغات جديدة". The cards of the next column are clipped mid-word.
  - The Current tab has no search or vehicle filter, while History has them.
- **Fix:**
  - Collapse empty columns to a 48 px strip showing the label and 0.
  - Use `scroll-snap` with an edge fade.
  - On mobile, switch to a segmented stage picker (counts per stage) over a single card list.
  - Add search (plate or WO number) to the Current tab.

---

## 2. Per-module notes

**Navigation and IA**
- The grouped sidebar (Monitor / Operate / Fleet / Maintain / Analyze / Manage) is clear, and mirroring is correct.
- "Home first" (`sign-in-and-roles.md:33`) duplicates a module item for 4 of 5 roles. Ops sees "الرئيسية" and "نظرة عامة"; the dispatcher sees "الرئيسية" and "الشحنات", and Home never lights up. Consider labelling Home as the role's page or dropping the duplicate. The decision is defensible but costs a row and adds doubt.
- Mobile drawer items are 28 px tall (`h-7`); use 40–44 px below `md`.
- `prefetch={false}` on every nav link makes each module switch a cold round trip (2–4.9 s in dev). Prefetch on hover or intent at least.

**Overview**
- Good "fleet now" plus "period performance" split.
- Three 16 px tall "Details" links (58×16).
- At 390, the KPI tiles stack one per row below a ~350 px map.

**Incidents** (see issues 1 and 3)
- On the detail page, the timeline floods with repeated "تذكير إلى مسؤول النظام: لم يستلمه أحد بعد" entries (8 near-identical rows on INC-1010). Collapse them into "تذكير ×8 · آخرها ١:١٧".
- The "Mine" label "الخاصة بي" reads like "private". Use "المسندة إليّ".

**Shipments**
- The 4 tiles plus the toolbar plus the Shipments / By vehicle toggle are a good model for other lists.
- `ts.free` ("free vehicles") is defined but never rendered, a gap against `shipments.md`.
- The column header `cols.ref` is "رقم العميل" (customer number), while search says "مرجع العميل". Use "مرجع العميل".
- Inline-edit cells look like plain text with a dotted underline. Add a pencil on hover or focus.

**Messages**
- The list timestamps fail contrast (issue 7).
- The quick replies scroll horizontally off-screen at 390 with no affordance.

**Vehicles / Drivers**
- The drivers score link's accessible name concatenates to "٧٣٦انخفض ٦ عن الـ٣٠ يومًا". Add an `aria-label` such as "الدرجة ٧٣، انخفضت ٦".
- At 390 the vehicle detail tabs (Maintenance, Costs) are off-screen with no scroll cue.

**Maintenance** (see issue 10)
- The schedule's h1 is "Maintenance", so the user loses where they are.
- The "Workshop day" control is a 14 px button.

**Fuel**
- Row order breaks the spec (`fuel.md:56`, "waiting checks first"): on admin@ar-1440 a "Needs attention" row sits 7th, under unflagged fills.
- Tile labels are truncated even at 1440 ("مركبات استهلاكها عال…"). Allow two lines.
- Doc drift: `fuel.md:50` says Finance doesn't see Fuel, but `permissions.ts:59` gives Finance `fuel: "view"` and the sidebar shows it. Update one of them.

**Compliance**
- The tabs plus the "show compliant" toggle are good.
- The single-row result leaves the page 70% empty at 1440. Fine.
- The TGA deadline should be a proper banner when anything is pending, not a 12 px hover line.

**Reports / Builder**
- Rich and consistent, with "How these numbers are calculated" on each tab.
- The 8 InfoTips are 14 px (issue 6).
- The tab strip scrolls without a cue at 390.
- "عرض البيانات" is a 16 px tall control.

**Users / Settings**
- At 390 the row actions sit off-screen and the settings sub-tabs (Branches, Workshops) are hidden.
- Use a `<select>` or a wrapping tab list on mobile.
- Every settings page's h1 is "Settings" (issue 4).

**Driver app**
- Best-in-class for the context: big keypad (`dir=ltr`), a red "Report" in the bottom nav, SOS in the header, the vehicle plate shown in Arabic and Latin, and auto-language (the Urdu driver lands on `/ur`).
- Fix issue 8, then keep it frozen as the reference for touch sizing.

**Microcopy (ar)**
- "طوبق العمود" (`ar.json:700,1144`) is awkward. Use "تطابق العمود" or "تمّت مطابقة العمود".
- "Enter للحفظ" (`:1159`) should be "اضغط Enter للحفظ".
- The rest reads natural and consistent. Keep the plain-verb style ("أسنده إليّ", "التواصل مع السائق").

---

## 3. Cross-cutting patterns that should become shared components

Input for the design-system and Storybook work.

| Component | Today | Should be |
|---|---|---|
| `EmptyState` | about 15 ad-hoc `border-dashed` divs with different padding, icon and copy | icon, title, one-line reason, optional action; variants `inline` (in a column or card) and `page` |
| `DataTable` mobile mode | 11 usages, all horizontal-scroll on phones; Incidents is hand-rolled | `columns[].priority` plus a `mobile="cards"` renderer; one row = one link; built-in `FilterBar` slot |
| `FilterBar` | search + `SelectMenu` + `FilterChip` + toggle rebuilt per page (shipments, fuel, compliance, users) | one bar: search, chips, "needs attention" toggle with count, reset, URL sync |
| `StatCard` grid | 7 usages, 1-, 2- or 4-column per page | `StatGrid` that is always 2 columns on mobile and 4 on desktop, label clamps to 2 lines, unit suffix without opacity |
| `InfoTip` | 14 px trigger, hover-first | 24 px hit area, opens on tap and Enter, used for every "how is this computed" |
| `NavBadge` | one red style | `urgency: danger | warning | neutral`, tooltip, links to a filtered view |
| `PageTabs` | link tabs on Incidents, Maintenance, Reports, Compliance and Users with different markup and no ARIA | one link-tab component: `aria-current`, count chip, scroll cue on overflow |
| `Timeline` | incident and work-order timelines | built-in grouping of repeated system events |
| `DetailLayout` | incident, shipment, vehicle and WO pages each order columns their own way | main + aside, with the aside (actions) first below `lg` |
| `LoadingState` / `ErrorState` | `loading.tsx` missing on 7 lists (incidents, vehicles, drivers, maintenance, fuel, users, messages); `error.tsx` exists only at (office), reports and settings | a skeleton per page type (list, detail, board) and an error panel with Retry and Home |
| `Money` / `formatSAR`, `Num` | currency label and digits differ per module | one formatter, Arabic-Indic in `ar` |
| `PageMeta` | none | a helper that builds `generateMetadata` titles from the header title |
| Unused primitives | `Segmented` and `SidePanel` have 0 JSX usages | use them (the maintenance stage picker on mobile, the fuel panel) or delete them from the kit |

i18n: the strings are split across `ar.json` and `en.json` plus 6 module dictionaries (`insights`, `compliance`, `maintenance`, `monitoring`, `report-builder`, `driver`). Settle on one structure, and add the CI checks for Latin digits in ar and for key parity, which is clean today.

---

## 4. What's good and must be kept

- **RTL done properly:** logical properties everywhere. No horizontal overflow on any of the 124 loads. The sidebar flips to the right in Arabic. Plates show both scripts. The keypad and numbers are forced LTR where needed.
- **Accessibility baseline:** only 2 axe rule types app-wide. Exactly one h1 per page. Status tokens are tuned to 4.5:1 (`identity.md`). The contrast failures come only from `opacity-*` and one badge.
- **A single permissions table** (`permissions.ts`) drives the sidebar, the pages and the server actions. Role landings work as specified: ops and admin go to Overview, dispatcher to Shipments, maintenance to Maintenance, finance to Reports. Roles hide items but never reorder them.
- **Suggested next step** on the incident page, and system-suggested verdicts on fuel checks. The system proposes and a human decides.
- **Shipments page model:** tiles that double as filters, the "needs a vehicle" focus, inline edit only before assignment, and the Shipments / By vehicle toggle.
- **Driver app:** multilingual auto-routing, a large PIN keypad, a persistent SOS, red Report in the nav, 0 axe violations, and no targets under 44 px in the app pages.
- **Arabic copy:** natural verbs, ICU plurals including dual forms, full ar/en key parity, and "how it's calculated" explanations on metrics.
- **URL-driven state:** tabs, filters, the fuel side panel (`?fill=`) and builder configs are all shareable links.
- **Shared header** (PageHeader on 28 pages): one place for the title and actions. Keep it, and add the page title (issue 4).
