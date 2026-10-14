# Masar Fleet: Storybook plan (agreed)

Authors: design-system lead and senior frontend engineer. Date: 2026-10-14.
Inputs: `docs/audit/design-system.md` §4 (DS), `docs/audit/dev.md` §4 (Dev), `docs/design-system/README.md`, `src/styles/tokens/*.css`, `src/components/ui/*`, and Figma `MxGb4AJrLqp2iw87yhY3Yt`, read only.
What Figma contains today (checked through MCP): 3 pages, `Cover`, `07 Iconography` and `19 Logo Mark`. There are no UI components. The variables are a stale shadcn palette. Each existing page uses one template: Header (Kicker, Title, Description), then the sections `Variants`, `On a dark surface`, `Anatomy`, `Usage` (Do / Don't) and `Tokens & code`. Variant properties are written as `Type=Mark`.
Rule: **code is the source of truth.** Storybook is generated from code, and Figma is rebuilt to match the same names.

---

## 1. Decisions

| Topic | Decision | Why (where DS and Dev disagreed) |
|---|---|---|
| Framework | `storybook@10.6.2` + `@storybook/nextjs-vite@10.6.2` (peers: next ^16, react ^19, vite 5–8) | Dev checked 10.6.2 with `npm view`. DS said v9, but v10 is current, supports `sb.mock()` and is the version the Vitest addon targets. |
| Builder fallback | `@storybook/nextjs` (webpack), only if a Next feature breaks under Vite | Both agree. |
| Tailwind | `@tailwindcss/vite` in `viteFinal`; alias `@ → src`; `preview.tsx` imports `src/app/globals.css` | Both agree. |
| Fonts | `.storybook/preview-head.html` loads IBM Plex Sans Arabic and Plex Mono, then sets the same CSS variables that `next/font` sets in `app/[lang]/layout.tsx` | Dev: `next/font` is unreliable under Vite, and a plain link stays close to production. |
| Story location | Co-located: `src/components/**/X.stories.tsx`. Foundations and templates go in `src/stories/{foundations,templates}/*.mdx|tsx` | Dev's layout. Stories move with their component, and MDX that is not tied to one component stays in one place. |
| Story titles | Must equal the Figma page names, e.g. `Components/08 Button`. `storySort` follows the page numbers (§2). | DS wanted renumbered 01–05 sections. We keep the numbered pages that already exist in Figma (07, 19). |
| Addons | `addon-docs`, `addon-a11y` (`parameters.a11y.test="error"`), `addon-themes`, `addon-vitest`, `@storybook/addon-designs@11.1.4` (Figma frame embedded in each story) | `addon-designs` is new to both proposals. It is a free Figma link per story until Code Connect exists. |
| Globals toolbar | **theme** Light/Dark: `withThemeByClassName` toggles `.dark` and `data-theme` on `<html>`. **locale** ar (default, `dir=rtl`) / en (`dir=ltr`): sets `<html lang dir>` and wraps the story in `ui/direction.tsx` DirectionProvider. **density** Compact/Touch: Compact removes `data-density`, Touch sets `data-density="touch"` on `<html>`. **viewport** 360 / 768 / 1280 / 1440. | Locale is limited to ar/en because the office console only has those. ur/hi/bn appear only on the `02 Typography` page and in the driver stories, through `parameters.locales`. Density uses the Figma mode names, not Dev's `default`. The 360 viewport is DS's choice: it is the smallest driver device, so it is the stricter test. |
| i18n | `.storybook/i18n.ts` `useStoryDict()` statically imports `src/i18n/dictionaries/{ar,en}.json` plus the TS dictionaries and picks one from the locale global. Components that take `dict` get it from args. | `getDictionary()` is async and server-only, so stories cannot call it. |
| Server-only mocking | `sb.mock()` in `preview.tsx` for `server-only` (empty), `@/db/client`, `@/server/*`, `@/lib/session` and `next/root-params`, with stubs in `.storybook/mocks/`. Server actions passed as props are `fn()` from `storybook/test`. `next/navigation` uses the framework mock, which DataTable needs for its URL state. | Dev's plan. No network and no PGlite in stories. |
| Fixtures | `src/stories/fixtures/*.ts`, plain typed objects copied from seed shapes. No real customer data. | The Storybook deploy may be public (see Hosting). |
| Maps and charts | Recharts goes inside a fixed-size frame. Map stories render a static MapLibre frame with a local style and no tiles; MapMarker is a DOM-only story. | Dev's plan, made concrete. |
| Hosting | A separate Vercel project (Hobby, free) on the same repo. Framework "Other". Build `npx storybook build -o storybook-static`, output `storybook-static`. Ignored Build Step: `git diff --quiet HEAD^ HEAD -- src/components src/styles src/stories .storybook`. | Both agree. Vercel Authentication on Hobby protects previews only, and production is public, which is acceptable because fixtures only. |
| Visual regression | **Playwright `toHaveScreenshot()`** over `storybook-static/iframe.html?id=…` in 2 modes: `ar-rtl-dark-touch` and `en-ltr-light-compact`. Baselines are committed in `tests/visual/`. | Free and unlimited, with no 5k/month cap. Chromatic's free tier remains optional, for review UI only. |
| Tests / CI | `vitest run --project storybook` covers render, `play()` and a11y. Then `storybook build`, then `playwright test tests/visual`. Runs as the `storybook` job in the planned `ci.yml`, and uploads diffs on failure. | Dev's runner, with DS's a11y gate. |
| Token docs | `scripts/gen-token-docs.mjs` gains a JSON output (`src/stories/foundations/tokens.json`). The MDX pages render tables from it and show live swatches with `getComputedStyle`. CI fails if the regenerated docs differ from the committed ones. | One generator feeds both the markdown docs and Storybook, so no new source of drift. |
| Docs page template | Every component's autodocs page uses the Figma template sections: Variants · On a dark surface · Anatomy · Usage (Do/Don't) · Tokens & code. | This gives the "looks like the Figma design system" parity. |

## 2. Figma ↔ Storybook parity map

Figma pages keep the existing `NN Name` scheme. Storybook groups: **Foundations** 01–07, **Components** 08–17, **Domain** 18–19, **Templates** 20.
Figma component and variant names equal the code props, e.g. `Button` `variant=default, size=sm` and `StatusPill` `tone=danger, size=md`. Figma variables use slash paths such as `status/danger/subtle`, which map to `--danger-subtle`.

| Storybook title | Figma page / component | Code path | Figma state |
|---|---|---|---|
| Foundations/01 Color | 01 Color · collections `Primitives` (Value) and `Color` (Light/Dark) | `tokens/primitives.css`, `tokens/color.css` | **Build.** The variables exist but are stale (primary #00655c vs code #10687f) and must be rebuilt from code. |
| Foundations/02 Typography | 02 Typography · text styles `type/display…plate` · modes Arabic/Latin/Urdu/Hindi/Bengali | `tokens/typography.css`, `globals.css` `@theme` | **Build.** Rename `Heading/Page` and the other styles; the font becomes IBM Plex Sans Arabic. |
| Foundations/03 Dimension | 03 Dimension · spacing and radius `sm…4xl` | `globals.css` `--radius-*` | **Build** |
| Foundations/04 Density | 04 Density · collection `Density` (Compact/Touch) | `tokens/density.css` | **Build** |
| Foundations/05 Elevation | 05 Elevation · `elevation/0..4` | new `tokens/elevation.css` (Phase 3) | **Build later** |
| Foundations/06 Motion | 06 Motion · `motion/duration/*`, `motion/ease/*` | new `tokens/motion.css` (Phase 3) | **Build later** |
| Foundations/07 Iconography | **07 Iconography** · 59 lucide symbols, sizes xs–3xl | `lucide-react`, `--control-icon-size` | **Exists.** Add the RTL-mirroring rule. |
| Components/08 Button | 08 Button · `Button` variant×size×state | `ui/button.tsx` | Build |
| Components/09 Form controls | 09 Form controls · `Input`, `SelectMenu`, `Switch`, `FormField` (Textarea, Checkbox, Radio later) | `ui/input.tsx`, `ui/select-menu.tsx`, `ui/switch.tsx`, `settings/field.tsx`→`ui/form-field.tsx` | Build |
| Components/10 StatusPill | 10 StatusPill · `tone=success…neutral`, `size`, `icon` | `ui/badge.tsx` + `fleet/status-badge.tsx` → `ui/status-pill.tsx` | Build |
| Components/11 Segmented & FilterChip | 11 Segmented & FilterChip | `ui/segmented.tsx`, `ui/filter-chip.tsx` | Build |
| Components/12 Card & KpiTile | 12 Card & KpiTile | `ui/card.tsx`, `ui/stat-card.tsx`→`ui/kpi-tile.tsx`, `ui/figure.tsx` | Build |
| Components/13 Overlays | 13 Overlays · Tooltip, InfoTip, DropdownMenu, Sheet, SidePanel, AlertDialog | `ui/{tooltip,info-tip,dropdown-menu,sheet,side-panel,alert-dialog}.tsx` | Build |
| Components/14 Table | 14 Table · DataTable, Pagination | `ui/data-table.tsx`, `ui/pagination.tsx` (`ui/table.tsx` once adopted) | Build |
| Components/15 Feedback | 15 Feedback · EmptyState, Skeleton, Alert, Toast | `fleet/{no-access,not-found-state,page-error}`→`ui/empty-state.tsx`, `ui/skeleton.tsx`, `incidents/emergency-banner.tsx`, `layout/app-toaster.tsx` | Build |
| Components/16 Navigation | 16 Navigation · Sidebar, PageHeader, NotificationBell | `ui/sidebar.tsx`, `layout/office-sidebar.tsx`, `fleet/page-header.tsx`, `layout/notification-bell.tsx` | Build |
| Components/17 Charts | 17 Charts · `chart/1..6` | `ui/chart.tsx`, `reports/report-chart.tsx` | Build |
| Domain/18 Plate & Map | 18 PlateNumber & MapMarker · Movement | `fleet/plate-number.tsx`, `fleet/movement.tsx`, `map/fleet-map.tsx` markers | Build |
| Domain/19 Logo Mark | **19 Logo Mark** · `Type=Mark/Lockup` | `brand/logo.tsx` | **Exists** |
| Templates/20 Templates | 20 Templates · Office list, Overview, Detail, Settings form, Driver home (Touch 360), Auth shell | composed from the above | Build |

Missing Figma pages to build: 01–06, 08–18 and 20, which is 18 pages. Each page is built **from code**:
- Variables come from `src/styles/tokens/*.css`. A rewritten one-way `figma-sync` script replaces `figma-sync-colors.js`.
- Components are captured from the published Storybook (each story is a reference frame) and then rebuilt as Figma components with the same props.
- The `Cover` page links to the Storybook URL.

## 3. Phased plan

**Owners.** Dev = frontend engineer. Design = design-system lead. Founder = decisions and access.
Effort is in person-days.

### Phase 0: Setup (Dev 1.5 d, Design 0.5 d)
- Tasks:
  - Install the §1 packages.
  - Write `.storybook/{main.ts,preview.tsx,preview-head.html,i18n.ts,mocks/}`.
  - Add the theme, locale+dir, density and viewport globals.
  - Add `storySort` by Figma page number.
  - Write a `DocsTemplate` MDX block that reproduces the Figma template sections.
  - Write the CI `storybook` job.
  - Create the Vercel project.
- Design: fix the page list (§2) and write the Do/Don't copy template.
- Done when:
  - `storybook dev` and `storybook build` both run clean.
  - Toggling theme, locale and density on a smoke `Button` story visibly changes `.dark`, `dir` and `data-density` on `<html>`.
  - CI passes.
  - The Vercel URL is live.

### Phase 1: Foundations from CSS (Dev 1.5 d, Design 0.5 d)
- Tasks:
  - Extend `gen-token-docs.mjs` to emit `tokens.json`.
  - Write MDX pages 01 Color (the semantic, status-quad, chart and brand groups, with Light/Dark shown side by side), 02 Typography (the scale for each script, with sample text in ar/en/ur/hi/bn), 03 Dimension, 04 Density (a token table and live Button/Input), and 07 Iconography (lucide search plus the size scale).
  - Show contrast ratios for each fg/bg pair.
- Design checks the names against the README rules and approves the code values as the palette that Figma will adopt.
- Done when:
  - Every `--*` in `tokens/*.css` appears on a page.
  - There is no hand-typed value.
  - CI fails on a token-doc diff.
  - The swatches update live when the theme changes.

### Phase 2: The first 15 components (Dev 5 d, Design 1 d review)
Order: shared primitives first, then the most-reused merges.
1. Button
2. StatusPill (Badge + StatusBadge merged; every tone map in one matrix)
3. PlateNumber
4. KpiTile (StatCard + reports/kpi + period-tile merged)
5. Input
6. FormField (promoted from settings/field)
7. SelectMenu
8. Switch
9. Segmented
10. FilterChip
11. Card (+Figure)
12. Tooltip + InfoTip
13. DropdownMenu
14. Sheet + SidePanel + AlertDialog (the overlays)
15. DataTable + Pagination

Each component gets:
- A `Default` story plus a `Variants` matrix (all variants × sizes × states).
- An `RTL` check: icons mirror and keyboard arrows reverse.
- A `play()` test for every interactive control.
- `parameters.design` set to the Figma frame URL, once that frame exists.

Done when:
- All 15 pass a11y with 0 violations in both themes.
- They have visual baselines in both modes.
- Each one renders in Touch with a height of at least `--touch-target`.
- Design signs off each page against the Figma page template.

### Phase 3: Domain patterns (Dev 4 d, Design 2 d)
- Tasks:
  - EmptyState (the 4 copies merged), PageHeader, EmergencyBanner (SOS states, reduced motion), NotificationBell, Skeleton/PageSkeleton, Chart and ReportChart (RTL mirroring), MapMarker (a shared factory from fleet-map and fill-map), Movement, Logo.
  - Add the `elevation.css`, `motion.css`, `z.css` and `--overlay` tokens, plus pages 05 and 06.
  - Design builds Figma pages 01–04 and 08–18 from Storybook, after edit access.
- Done when:
  - Every story is in Storybook with fixtures only and no server import.
  - No `shadow-[…]` or `bg-black/NN` remains in the storied components.
  - The Figma pages exist with matching component and variant names.

### Phase 4: Page templates and Code Connect (Dev 3 d, Design 2 d, Founder 0.5 d)
- Templates, all from fixtures:
  - Office list page (PageHeader + Toolbar + DataTable + SidePanel)
  - Overview (KpiTiles + chart + mini-map)
  - Detail page
  - Settings form
  - Driver home (Touch, 360)
  - Auth shell
  - Empty / Error / No-access
- Code Connect (`@figma/code-connect@2.0.1`, `*.figma.tsx`) for Button, StatusPill, PlateNumber, KpiTile, Input/FormField and EmptyState.
- Publish the Figma file as a library.
- Done when:
  - Templates render in ar-rtl and en-ltr in both themes.
  - Dev Mode in Figma shows the real import snippet for those 6 components.
  - Each Storybook docs page links to its Figma frame, and each Figma page links back.

Total: about 15 Dev days, about 6 Design days, plus the founder decisions in §5.

## 4. Component cleanup before or with stories (the minimum)
Do these in the same PR as the component's first story. Anything else waits.

1. **One focus ring.**
   - Add a `focus-ring` utility in `globals.css`: `outline-2 outline-ring outline-offset-2`, as identity.md specifies.
   - Replace `ring-3 ring-ring/35` in button, segmented, filter-chip and select-menu; `ring-ring/50` in input and badge; and `ring-ring/30` in switch.
   - Do this with Phase 2, because otherwise the visual baselines would be wrong.
2. **Tone names match the tokens.** Use `success|warning|danger|info|neutral` in StatusPill and KpiTile, and remap the domain tone maps (vehicle, driver, …) as data. KpiTile `info` uses `info-subtle`, not `primary/10`.
3. **Merge the duplicates that get stories:**
   - Badge + StatusBadge → `StatusPill` (adds `size` and an `icon` slot)
   - StatCard + reports/kpi + period-tile → `KpiTile`; delete `compliance/overview-card`
   - no-access + not-found-state + page-error → `EmptyState` (Phase 3)
4. **Density.** These read `--control-height`, `--control-padding-x` and `--control-icon-size` (Touch ≥ `--touch-target`):
   - Button: all sizes, with `xs/sm/icon-*` as `calc()` offsets of the control tokens
   - SelectMenu `control` and `fieldSelect`
   - Segmented, FilterChip, Pagination and Switch

   Also fix the wrong select-menu size comments.
5. **Primitive leaks in storied components.** Switch `bg-white` → `bg-background`. FilterChip `primary/10` → `brand-subtle`. Sheet and AlertDialog overlays → `--overlay`.
6. **Typing.** `PlateNumber.row` becomes `"ar" | "en"`, and SelectMenu, Segmented and Switch get component wrappers (`<Segmented value onChange>` with `role=radiogroup`) so that stories have args.

Out of scope here: migrating the 92 raw `<input>`, 70 raw `<button>` and 26 raw `<table>` call sites. The storied components make those migrations safe, and they follow later.

## 5. Founder: decide or do
1. **Figma edit access** to `MxGb4AJrLqp2iw87yhY3Yt` for the design lead. Everything Figma-side in Phases 3–4 is blocked until then.
2. **Approve the palette fix in Figma.** Figma adopts the code values (primary `#10687f`, foreground `#13161b`, border `#dde0e4`, IBM Plex Sans Arabic) and drops the shadcn defaults and the old teal palette.
3. **Approve the Figma page scheme in §2** (numbered pages 01–20, keeping 07 and 19) and the naming rule that Figma props equal code props.
4. **Approve a second Vercel project** (Hobby, free), `masar-fleet-storybook`, on the same repo. Accept that it is public: it uses fixture data only.
5. **Code Connect plan.** Dev Mode Code Connect needs a Figma Organization or Enterprise seat, which is paid. Approve that cost, or accept the free fallback: `addon-designs` links plus a mapping table in the docs.
6. **Approve CI**: a GitHub Actions `ci.yml` with the Storybook job and committed visual baselines. Merges to `main` go through PRs.
7. **Optional:** Chromatic free tier for review UI. It is not required.
