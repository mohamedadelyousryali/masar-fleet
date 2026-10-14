# Masar Fleet: Design System Audit

Scope: `src/styles/tokens/*`, `src/app/globals.css`, `src/components/{ui,fleet,...}`, `docs/design-system/*`, `docs/ux/identity.md`, and Figma file `MxGb4AJrLqp2iw87yhY3Yt`. Figma was read only.
Date: 2026-10-14. Method: static reading and grep counts, so the counts are approximate. Items marked **verify** need a runtime check.

---

## 1. Token health

### 1.1 Architecture (good)
- The token layers are clean: Primitives → Semantic → Component.
  - Primitives are oklch values in `@theme static`, and the palette is closed with `--color-*: initial`.
  - Semantic color tokens live in `color.css` (`:root` / `.dark`), density in `density.css` (`[data-density="touch"]`), and script typography in `typography.css` (`:lang()`).
  - Component tokens are `--control-*`, `--map-marker-*` and `--plate-*`.
- Modes are switched by class or attribute, never by media query. This matches the README rules.
- The status set is complete: `<s>`, `-foreground`, `-subtle` and `-subtle-foreground` for success, warning, danger, info and neutral, plus `warning-text`.

### 1.2 Drift: code vs docs vs Figma
The code is the source of truth (README says so). Both the docs and Figma lag behind it.

| Where | Drift | Fix |
|---|---|---|
| `docs/design-system/color.md` (claims to be generated) | Lists `--input` as neutral-250 / 750, but the code has `--input: var(--border)`. Omits `--border-subtle` (neutral-100/850) and `--border-strong` (neutral-300/700). | Re-run `npm run tokens:docs` and fail CI on a diff. |
| `docs/design-system/primitives.md` | Fonts listed as `ibm-plex-sans` and `noto-sans-arabic`; the code uses IBM Plex Sans Arabic. | Regenerate. |
| `docs/design-system/dimension.md` | Radius stops at `2xl`, but `globals.css` also defines `3xl` and `4xl`. The type scale lists a 56px display size with no token. | Document or delete `3xl`/`4xl`; add a `display` token or drop it. |
| `docs/ux/identity.md` | Says "values live in globals.css"; they moved to `src/styles/tokens`. 8 values are stale: dark primary 0.76 vs 0.745, dark card 0.230 vs 0.235, light warning 0.780 vs 0.800, dark muted-fg 0.690 vs 0.700, light fg, chart-6, dark chart-1, and a separate input border. | Replace the literal values with references to token names. |
| `docs/design-system/figma-sync-colors.js` | Uses old names (`status/ok`, `teal`, a `Responsive` collection). | Rewrite against the current token names, or delete. |
| Figma variables (node 21:2) | These are shadcn defaults or an old palette: `--primary` #00655c (code #10687f), `--foreground` #0a0a0a (code #13161b), `--muted-foreground` #737373 (code #656b73), `--border` #e5e5e5 (code #dde0e4). The font is IBM Plex Sans, not the Arabic family. | Rebuild the Figma collections from the tokens (Primitives / Semantic with Light/Dark modes / Density with Compact/Touch). |
| Figma text styles | `Heading/Page`, `Body/Base`, `Mono/Caption`… vs docs `type/display, heading, title, lead, body-lg, body, caption, plate`. | Use one naming scheme: the docs names. |
| Figma structure | Only 3 pages (Cover, 07 Iconography, 19 Logo Mark). The numbering implies 01–19 were planned. No UI components; only 59 lucide icon symbols, icon sizes xs–3xl and the Logo Mark. The file is not published as a library. | See Section 4.4 for parity. |

### 1.3 Naming and rule breaks
- `--plate-bg` / `--plate-fg` map to `bg-plate` and `text-plate-foreground`. That is two names for one meaning, which breaks rule 1. Pick `plate` / `plate-foreground`.
- `--color-brand: var(--primary)` creates `bg-brand`, which sits next to the primitive `bg-brand-700` and the semantic `bg-brand-subtle`. They are easy to confuse. Hits include incident-actions, verdict-form and import-wizard. Use `bg-primary`.
- `@theme inline { --font-sans: var(--font-sans), var(--font-script) }` refers to itself. **Verify** it resolves rather than cycling.
- Focus ring: identity.md says "2px `outline-ring` at full strength, offset 2, not ring/50". Components do something else:
  - `ring-3 ring-ring/35` in button, segmented, filter-chip and the select-menu control.
  - `ring-ring/50` in input and badge.
  - `ring-ring/30` in switch.

  Pick one `focus-ring` utility and apply it everywhere.
- Status tint uses two mechanisms. StatusBadge uses the `*-subtle` tokens (correct), while StatCard uses `bg-success/12` and `bg-warning/15`.
- StatCard `info` uses `bg-primary/10 text-primary`, i.e. brand used as status, which violates identity.
- Tone vocabularies: there are three. StatusBadge uses `ok|info|warn|danger|neutral`, StatCard uses `ok|warn|danger|info|muted`, and the tokens use `success|warning|danger|info|neutral`. Standardise on the token names.
- `cn` is imported from two places: `"cn"` in 16 files and `@/lib/utils` (a re-export) in 75. Pick one.
- `status-badge.tsx` has a stale comment ("status tokens in globals.css").

### 1.4 Missing token collections
- **Elevation.** There are no shadow tokens. Usage is `shadow-sm` 11, `lg` 9, `xs` 6, `none` 6, `xl` 3, `md` 2, `2xl` 1, plus about 11 arbitrary `shadow-[…]` values (landing color-mix, sidebar ring, switch thumb, map-marker inline `rgb(0 0 0/.35)`). Proposed scale: `--elevation-0..4` mapped to card, popover, sheet and dialog, with a dark-mode variant.
- **Motion.** `side-panel` hardcodes a JS easing curve with 520/420ms durations. Proposed: `--motion-duration-{fast,base,slow}` and `--motion-ease-{standard,emphasized}`, with a `prefers-reduced-motion` override.
- **Z-index.** None exist. Proposed layers: sticky header, sidebar, panel, overlay, popover, toast.
- **Scrim / overlay.** Sheet uses `bg-black/10` and alert-dialog uses `bg-black/20`. Add `--overlay` with Light/Dark values.
- **Size.** `side-panel` `PANEL=420`, `w-[420px]`, `h-[520px]` ×2, `w-[300px]`, `w-[290px]`. Add `--panel-width` and named layout sizes.

### 1.5 Hardcoded values and one-off classes (grep counts)
| Pattern | Count | Notes |
|---|---|---|
| `text-[13px]` | 33 | Mostly in TableHead, select-menu items, pagination, office-sidebar, messages and maintenance. There is no 13px step in the scale; add `text-sm-dense` or snap to `caption`/`body`. |
| `text-[11px]`, `text-[10px]`, `text-[12px]` | 12 / 4 / few | In plate-number, the switch count chip and badges. |
| Landing `text-[3.75rem]`, `[3.4rem]`, `[2.6rem]` | 3 | Should use the missing `display` token. |
| Arbitrary w/h/size | 49 | Includes table column widths `w-[12%]…w-[36%]` (a missing column-width API), `size-[560px]` and `size-[480px]`. |
| `py-[5px]` | 2+ | In button `sm` and plate-number. |
| `rounded-[min(var(--radius-md),10px)]` | button | This should be a token. |
| `bg-white`, `text-white/80`, `border-white` | switch, driver/fuel-log | Primitive colors in UI. |
| Raw hex in TSX | 4 files | `driver/layout.tsx` themeColor `#115266` (brand-800), `manifest.ts`, the `api/icon` route, and the fleet-map token→rgb resolver. Generate these from tokens at build time. |
| Landing `story-cards` | 1 | Uses its own private vars (`--line-strong`). |

### 1.6 Dark mode coverage
- Coverage is **good**: `.dark` remaps every semantic token, and only button, input and segmented add `dark:` overrides.
- Plate and map-marker dark policies are documented.
- Remaining gaps:
  - Hardcoded shadows and the `rgb(0 0 0/.35)` marker shadow don't adapt.
  - The black overlays are fixed.
  - The `#115266` themeColor is light only; add a `media` dark themeColor.

### 1.7 Density coverage (weak)
- Only **Button `size=default`** and **Input** use `--control-*`.
- These are fixed sizes and ignore Touch: button `xs/sm/lg/icon*` (h-9, size-8…), select-menu `control` (h-7), segmented (h-6), filter-chip (h-7), pagination buttons (h-7), switch (h-8 / `h-[18px]` track) and StatCard (h-24).
- `--surface-radius`, `--page-padding` and `--page-gap` are only defined (1 file); no component uses them.
- The select-menu comments are wrong: `control` says "32px" but is h-7 = 28px, and `fieldSelect` says "36px inputs" but Input is 32px.
- Result: Touch mode reaches the driver app only through bespoke components.

---

## 2. Component inventory

Usage counts are the number of files that import the component. Status values: **solid** / **API cleanup** / **duplicate** / **dead** / **ad hoc**.

| Component | Variants / props | Uses | Status | Notes |
|---|---|---|---|---|
| ui/button | variant: default, outline, secondary, ghost, destructive, link; size: default, xs, sm, lg, icon, icon-xs, icon-sm, icon-lg | 59 | API cleanup | 126 `<Button>` vs **70 raw `<button>`**. Only `default` follows density. Uses arbitrary color-mix hover. |
| ui/input | (native props) | 2 | API cleanup | **92 raw `<input>` in 35 files** and 13 raw `<textarea>`. |
| ui/select-menu | exports `control`, `fieldSelect`, menu parts | 15 | API cleanup | Class-string exports, not components; sizes disagree with Input; `shadow-lg`. |
| ui/segmented | `segmentedClass`, `segmentClass(active)` | 2 | API cleanup | Class helpers; h-6; needs a `<Segmented value onChange>` with a radio-group role. |
| ui/filter-chip | `chipClass`, `FilterChip` | 4 | API cleanup | Uses `primary/10` instead of `brand-subtle`. |
| ui/switch | `switchClass`, `SwitchTrack`, `SwitchLabel` | 3 | API cleanup | Not the base-ui Switch; `bg-white` thumb and an arbitrary shadow. |
| ui/badge | shadcn variants | 2 | duplicate | Overlaps fleet/status-badge. |
| ui/card | size default/sm | 22 | solid | `shadow-xs` plus `ring-1`; move to the elevation token. |
| ui/table | shadcn parts | **0** | dead | 26 raw `<table>` in 24 files instead. |
| ui/data-table | URL-driven; filters (select/toggle), tools, actions, summary, page/pages/size, empty, labels, classNames | 10 | API cleanup | Raw search `<input>`; inline empty state; its own sticky thead (`tableBox`); no column-width or column-alignment API. |
| ui/pagination | page, pages | 2 | API cleanup | Raw `<button>` at h-7, `text-[13px]`. |
| ui/side-panel | PanelHost, PanelShell, PanelClose, PanelLink, PanelTrigger, usePanelOpen | 6 | solid (tokenise) | Width 420 plus JS easing and durations are hardcoded. |
| ui/stat-card | tone ok/warn/danger/info/muted, icon, value, label | 7 | duplicate | Overlaps reports/kpi (3), overview/period-tile (1) and compliance/overview-card (0, dead). Fixed h-24. |
| ui/figure | value, unit | 3 | solid | `text-[0.6em]` unit. |
| ui/info-tip | InfoTip, TitleWithInfo | 5 | solid | |
| ui/sheet | shadcn | 5 | solid | `bg-black/10` overlay. |
| ui/alert-dialog | shadcn | 1 | solid | `bg-black/20` overlay. |
| ui/dropdown-menu | shadcn | 7 | solid | |
| ui/tooltip | shadcn | 5 | solid | |
| ui/skeleton | | 5 | solid | |
| ui/sidebar | shadcn (723 lines) | 4 | solid | Arbitrary ring shadow. |
| ui/chart | recharts wrapper | 3 | solid | Chart-1..6 tokens. |
| ui/separator, ui/direction | | 1 / 1 | solid | |
| ui/avatar, ui/scroll-area | | **0 / 0** | dead | **Verify** whether initials avatars are hand-rolled elsewhere. |
| fleet/plate-number | letters, number, row?: string, className; `plateText` | 24 | solid (tighten) | Type `row` as `"ar" \| "en"`. Uses `text-[11px]`, `[12px]`, `py-[5px]`. TODO(verify) on Latin letter order. |
| fleet/status-badge | tone plus maps: vehicle, driver, expiry, severity, incident, workOrder, trip | 25 | API cleanup | No size and no icon slot (identity calls for shape plus color). Will become StatusPill. |
| fleet/movement | movementTone, movementIcon | 3 | solid | A good shape-plus-color model to copy. |
| fleet/page-header | title, parent?, ownHeading?, children | 28 | solid | Portals into the header. |
| fleet/no-access (+ViewOnlyNote), not-found-state, page-error | | 30 / 2 / 3 | duplicate | All three use the same dashed `place-items-center py-20` box. The data-table empty state is a 4th copy. |
| fleet/page-skeleton | PageSkeleton, ListSkeleton | 12 | solid | |
| map/fleet-map + overview/fill-map (mini-map) | | 4 / 1 | duplicate | Inline marker HTML and shadow are duplicated in both. |
| reports/kpi, overview/period-tile | | 3 / 1 | duplicate | See stat-card. |
| shipments/import-wizard, fuel import-wizard | | 2 / 1 | duplicate | Two wizard implementations; extract Stepper. |
| settings/field | label, hint, children | 14 | ad hoc | This is the de facto FormField; promote it to ui. |
| layout/* (header-actions, notification-bell, name-menu, office-sidebar, live-pulse, app-toaster) | | 1–5 | solid | office-sidebar has 4 `text-[13px]`. |
| driver/* (bottom-nav, trip-button, safety-check) | | 1–2 | solid | The only real Touch surfaces. |
| auth/auth-shell, brand/logo | | 4 / 4 | solid | |
| reports/period-bar, report-chart, download-menu | | 3 each | solid | |

---

## 3. Missing components (needed now)

1. **Form set.** Evidence: 92 raw inputs, 13 textareas, 3 checkboxes and 6 radios. Needed: Textarea, Checkbox, RadioGroup, Select (component, not class strings), Combobox (driver and vehicle pickers), DatePicker/DateRange (reports, expiry), Label, and **FormField** (label, hint, error, required). FormField promotes settings/field. All of these should be on `--control-*` density.
2. **StatusPill.** It merges Badge and StatusBadge with the StatCard tones. API: `tone: success|warning|danger|info|neutral`, `size: sm|md`, `icon?`, `dot?`. The tone maps (vehicle, driver…) are kept as data.
3. **KpiTile.** It merges StatCard, reports/kpi and period-tile. API: `label`, `value`, `unit`, `delta?`, `tone?`, `icon?`, `href?`, `info?`. Delete compliance/overview-card.
4. **EmptyState.** API: `icon`, `title`, `body`, `action`, `variant: empty|error|no-access|not-found`. It replaces 4 copies.
5. **Table** with a column API (`width`, `align`, `numeric`, `sticky`), used by DataTable. It replaces 26 raw tables and the `w-[NN%]` classes.
6. **MapMarker.** A token-driven HTML marker factory shared by fleet-map and fill-map, with variants for status, selected and cluster.
7. **Tabs.** **Verify** for hand-rolled tabs. maintenance-tabs and settings-nav suggest the need.
8. **Dialog/Modal.** Only AlertDialog and Sheet exist.
9. **Toast API.** A wrapper over app-toaster with success/error/undo.
10. **Alert / Callout / Banner.** For emergency and expiry warnings, and the ViewOnlyNote.
11. **Stepper / Wizard.** Shared by both import wizards.
12. **Toolbar.** A filter bar row: search, chips, segmented and actions, extracted from data-table.
13. **Progress / Meter.** For driver score, fuel level and compliance %.
14. **Breadcrumb.** page-header's `parent` is a one-level breadcrumb.
15. **Avatar adoption.** The component exists but is unused.

---

## 4. Storybook proposal (zero cost)

### 4.1 Stack
- `storybook@9` with `@storybook/nextjs-vite`. Addons: `addon-themes`, `addon-a11y`, `addon-docs` and `addon-vitest` (stories run as tests).
- Global CSS: import `src/app/globals.css` in `.storybook/preview.ts`. Fonts load through `next/font` mocks, or the same Google Fonts link.
- Output is `storybook build`, a static `storybook-static/`. Deploy it as a separate Vercel project on the free tier, or on GitHub Pages.
- Optional: Chromatic free tier (5k snapshots a month) for visual diffs on PRs. Run only the Foundations and Domain stories to stay under the cap.
- CI: `storybook build` plus `test-storybook` (a11y and interaction) on PRs.

### 4.2 Toolbar globals (decorators in preview.ts)
| Global | Values | Applies |
|---|---|---|
| `theme` | Light / Dark | `withThemeByClassName` toggles `.dark` on `<html>`. |
| `locale` | ar (RTL) / en (LTR) / ur / hi / bn | Sets `<html lang dir>`; wraps the `DirectionProvider`; loads the locale's messages. |
| `density` | Compact / Touch | Sets `data-density` on `<html>`. |
| `viewport` | 360 driver / 768 / 1280 / 1440 | Built-in viewport addon. |

Every story renders under all four globals, and Chromatic modes snapshot `ar-dark-touch` and `en-light-compact` as the two extremes.

### 4.3 Story tree, with controls/args per story
```
01 Foundations/
  Color            swatch grid generated from color.css (semantic, status quad, chart, brand); args: none, reads CSS vars live
  Typography       type ramp per script (ar/en/ur/hi/bn); args: sample text, weight
  Density          control-height/padding table + live Button/Input; uses density global
  Spacing, Radius  scale tables from tokens (incl. 3xl/4xl decision)
  Elevation/Motion/Z  (after tokens exist)
  Icons            lucide set + size scale xs–3xl; args: size, strokeWidth, search
02 Primitives/
  Button     args: variant, size, disabled, loading, iconStart, iconEnd, children
  Input/Textarea/Select/Combobox/Checkbox/Radio/Switch  args: size, disabled, invalid, placeholder, value
  FormField  args: label, hint, error, required, control (select)
  Badge->StatusPill  args: tone, size, icon, dot, label
  Segmented, FilterChip  args: options, value, count, disabled
  Card, Tooltip, InfoTip, DropdownMenu, Sheet, AlertDialog, Dialog, Skeleton, Avatar, Figure (args: value, unit)
03 Patterns/
  DataTable  args: rows (0/5/50), filters, loading, empty, density; mocks next/navigation for URL state
  Pagination args: page, pages
  Toolbar, EmptyState (args: variant, title, action), Toast, Alert, Stepper (args: steps, current), Tabs, SidePanel (args: open, width)
  PageHeader args: title, parent, actions
04 Domain/
  PlateNumber  args: letters, number, row ("ar"|"en"|two-row); story matrix of real plate formats
  StatusPill/ToneMaps  every vehicle/driver/trip/incident/workOrder status in one matrix
  KpiTile      args: label, value, unit, delta, tone, icon, info
  MapMarker    args: status, selected, heading, cluster count; rendered in a static MapLibre frame
  Movement, DriverScore, Logo (Mark/Lockup)
05 Templates/
  Office list page (PageHeader + Toolbar + DataTable + SidePanel)
  Overview dashboard (KpiTiles + chart + mini-map)
  Detail page, Settings form, Driver app home (Touch, 360px), Auth shell, Empty/Error/No-access
```
- Stories use fixture data from `src/lib/demo` (or equivalent). There are no network calls; mock server actions with `fn()`.
- MDX docs pages in Foundations replace the hand-maintained `docs/design-system/*.md` later, so one source is generated from the tokens.

### 4.4 Figma parity
- Mirror the story tree in Figma page numbers: 01 Foundations … 05 Templates. The existing `07 Iconography` and `19 Logo Mark` pages fold into Foundations/Icons and Domain/Logo.
- Name Figma components and variant properties exactly like the code props: `Button` with `variant=…, size=…`, and `StatusPill` with `tone=…`.
- Variables: rebuild them from the code tokens with collections Primitives, Semantic (Light/Dark) and Density (Compact/Touch). Use slash paths that match the token names (`status/danger/subtle`). This is a one-way export script from `src/styles/tokens`, replacing the stale `figma-sync-colors.js`.
- Text styles: rename them to the docs scale (`type/heading`…).
- **Later:** Code Connect (`figma.connect`) for Button, StatusPill, PlateNumber and KpiTile once Figma has those components, and publish the file as a library. This is blocked on Figma edit access.

### 4.5 Rollout order
1. Storybook scaffold, the three globals, Foundations (from tokens) and the 6 existing solid primitives.
2. Fix the token drift: regenerate the docs, add the CI diff check, unify the focus ring, and standardise tone names.
3. Build the Form set and StatusPill/KpiTile/EmptyState in Storybook first, then migrate call sites (raw `<input>`/`<button>`/`<table>`).
4. Add the Elevation/Motion/Z/Overlay tokens and extend density to every control.
5. Do the Figma rebuild and Code Connect.
