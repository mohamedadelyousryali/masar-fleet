# Proposal: responsive office app (breakpoints, tablet, grid)

| | |
|---|---|
| **Status** | Done (all four decisions: yes). [02-semantic/responsive.md](../02-semantic/responsive.md) describes the result; two pieces are left, see the end |
| **Branch** | `ds/semantic` |
| **Tier** | 02 · Semantic › Responsive |
| **Scope** | The office SaaS (the driver app is phone-only and stays as it is) |

---

## What we have today

Checked in the code and in the app at 390, 820, 1280 and 1920px.

### Breakpoints

We never chose any: they're Tailwind's defaults, and nothing in our tokens or docs names them.

| Name | From | Uses in the office app |
|---|---|---|
| `sm` | 640px | 40 |
| `md` | 768px | 24 |
| `lg` | 1024px | 86 |
| `xl` | 1280px | 14 |
| `2xl` | 1536px | 0 |

### Where the app decides "this is a small screen"

Three different answers, written in five places:

| Where | Line | What changes |
|---|---|---|
| `responsive.css` (tokens) | below 1024px | Mobile mode: 44px controls, 16px page padding |
| `use-mobile.ts` (shadcn) | below 768px | The sidebar becomes a slide-over sheet |
| `sidebar-auto-collapse.tsx` | below 1024px | The sidebar folds to its icon rail |
| `side-panel.tsx`, `mini-map.tsx` | 1024px, typed in JS | Panel animation, map padding |

### Tablet (768–1023px)

There's no tablet mode. A tablet gets a mix:

- **Phone controls:** Mobile tokens, so buttons and inputs are 44px tall.
- **Desktop layout:** the icon-rail sidebar and desktop page layouts.
- **Tables are cut:** the vehicles table runs past the screen and scrolls sideways with no hint.

### Page padding

`--grid-margin` and `--grid-gutter` exist in Responsive (24px desktop, 16px mobile), but **nothing uses them**. The office layout types `p-4 sm:p-5` (16px, then 20px) instead.

### Wide screens

There's no maximum width. At 1920px the content is 1654px wide, so KPI cards, charts and tables stretch across the whole screen.

### Grid

There's no grid. Each page writes its own columns:

- **29 column patterns:** `sm:grid-cols-2` (15), `lg:grid-cols-2` (6), `sm:grid-cols-3`, `xl:grid-cols-4`, and more.
- **The same layout breaks at different points:** a 2-column card grid switches at `sm` on one page, `md` on another and `lg` on a third.
- **Side panels have 6 different widths:** `360px`, `380px`, `400px`, `18rem`, `12rem`, `1fr`.
- **Figma doesn't match:** Figma v1.5 had an "Office 12-col" grid style; the code has no 12-column grid.

## Proposal

### 1. Four breakpoints, named after the device

| Token | From | Device | Tailwind prefix |
|---|---|---|---|
| `breakpoint/tablet` | 768px | Tablet | `md:` |
| `breakpoint/laptop` | 1024px | Laptop | `lg:` |
| `breakpoint/desktop` | 1280px | Desktop | `xl:` |
| `breakpoint/wide` | 1536px | Large monitor | `2xl:` |

- **Below 768px is phone**, which needs no breakpoint (mobile first).
- **`sm` (640px) goes:** large phones get the phone layout. Its 40 uses move to `md`.
- **One source for JS too:** `use-mobile.ts`, the sidebar collapse, the side panel and the mini map read the same values, not typed numbers.

### 2. Responsive gets a Tablet mode

| Token | Mobile (< 768) | Tablet (768–1023) | Desktop (≥ 1024) |
|---|---|---|---|
| `control-height` | 44 | 40 | 32 |
| `control-icon-size` | 20 | 20 | 16 |
| `touch-target` | 44 | 44 | 32 |
| `page-padding` | 16 | 20 | 24 |
| `page-gap` | 16 | 20 | 24 |

- **Touch where it's needed:** a tablet keeps 44px touch targets but gets less padding than a phone.
- **The layout reads the tokens:** it uses `--grid-margin` and `--grid-gutter`, so the padding finally follows them.

### 3. A maximum content width

Add `--grid-max-width: 1440px`. On wider screens the content stays centered, with the page color on both sides.

### 4. A grid

| Screen | Columns | Gutter | Margin |
|---|---|---|---|
| Phone | 4 | `page-gap` 16 | `page-padding` 16 |
| Tablet | 8 | 20 | 20 |
| Laptop and up | 12 | 24 | 24 |

- **Same grid in Figma and code:** this is the Figma layout grid (one grid style per mode), and the same in code.
- **Pages use named layouts, not their own `grid-cols-*`:**
  - `layout-cards`: KPI and stat cards. 1 → 2 → 4 columns.
  - `layout-split`: content plus a side panel. The panel goes under the content below laptop, and its width is one token, `--layout-panel-width: 360px`.
  - `layout-form`: 1 → 2 columns.
- **Tables:** below laptop a table shows its key columns and hides the rest, instead of scrolling sideways with no hint.

## Decisions

1. Breakpoints: the four above, and drop `sm`. Yes.
2. A Tablet mode in Responsive. Yes.
3. A maximum width of 1440px. Yes.
4. The grid: 4 · 8 · 12 columns with named layouts. Yes.

## Decided while building

- **The class prefix is the device name**, not Tailwind's: `tablet:`, `laptop:`, `desktop:`, `wide:` (the table above first kept `md:` `lg:`). The token is `--breakpoint-laptop` and Figma `breakpoint/laptop`, so the class says the same word (naming rule 7). 258 prefixes changed; `sm:` and `md:` both became `tablet:` (no element used both on the same property).
- **`layout-cards` goes to 4 columns at `desktop` (1280), not `laptop`.** With the sidebar open, a laptop leaves about 720px, too narrow for 4 cards.
- **The max width is done with padding, not a wrapper**, so pages that fill the height (`h-full`, messages) keep working.
- **Renames into groups:** `--touch-target` → `--control-touch-target`, `--control-radius` → `--control-border-radius`, `--surface-radius` → `--surface-border-radius`. The side panel width is `--grid-panel-width`.
- **Moved to named layouts:** 4 card grids (`layout-cards`), 4 content + panel pages (`layout-split`; 380 and 400px panels became 360), 6 forms (`layout-form`). One-off grids (3 and 5 columns, the settings nav, the report builder) keep their own columns for now.
- **JS reads the breakpoints from `src/lib/breakpoints.ts`** (the sidebar sheet, the sidebar collapse, the side panel, the mini map, the landing animation). A test fails if it differs from the tokens.

- **One `grid` group, named like Figma's layout grid.** `page/padding`, `page/gap` and `page/max-width` became `grid/margin`, `grid/gutter` and `grid/max-width`, next to `grid/columns` and `grid/panel-width`: the same three fields (Count, Gutter, Margin) a Figma Layout grid binds to. The `page` group is gone.

## Left to do

- **Tables below laptop.** The data table still scrolls sideways on a tablet. Showing the key columns and hiding the rest needs a choice per table, so it goes with the DataTable component.
- **Tokens no component reads yet.** `--control-icon-size`, `--control-border-radius`, `--control-touch-target` and `--surface-border-radius` have values per mode, but Button, Card and the rest still use fixed classes (`rounded-lg`, `[&_svg]:icon-size-md`). They get wired when we build those components, and that will change how controls look on tablets and phones.
