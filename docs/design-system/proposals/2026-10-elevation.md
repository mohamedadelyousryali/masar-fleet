# Proposal: Elevation (shadows by role)

| | |
|---|---|
| **Status** | Done. [01-primitives/box-shadow.md](../01-primitives/box-shadow.md) and [02-semantic/elevation.md](../02-semantic/elevation.md) describe the result |
| **Branch** | `ds/semantic` |
| **Tier** | 01 · Primitives › box-shadow · 02 · Semantic › Elevation |

---

## What we had

No shadow tokens. Components wrote Tailwind's default steps by hand: 30 shadows in 22 files (the landing page left out, it's brand art).

| Value | Uses | Where |
|---|---|---|
| `shadow-xs` | 6 | Card, the DataTable box, the roles matrix box, chat bubbles, the chat date chip, maintenance list items. Three of them add `dark:shadow-none` |
| `shadow-sm` | 11 | Hover on clickable cards (demo ×2, maintenance list), remove buttons on notes and files, the selected segment (incidents), the SOS button, the link chip on the overview map, the driver app's phone column, the sidebar's inset main panel and floating variant |
| `shadow-md` | 2 | DropdownMenuContent, the overview map legend |
| `shadow-lg` | 5 | Sheet, SelectMenu (overrode the dropdown's `md`), dropdown submenu, the live-map side panel, the work-order autocomplete |
| `shadow-xl` | 3 | AlertDialog, the chart tooltip, the notification popover |
| `shadow-[…]` | 3 | Switch thumb `0 1px 2px rgb(0 0 0 / .25)`; the sidebar's `outline` button drew a 1px border as `0 0 0 1px` (×2) |
| Inline `box-shadow` | 2 | Map markers (`fleet-map.tsx`, `fill-map.tsx`): a 2–3px ring + `0 1px 4px rgb(0 0 0 / .35)` |
| Not elevation | — | `ring-*` on cards, menus and dialogs (a 1px edge), `aria-invalid:ring-*` (a red ring), the roles matrix head's `inset 0 -1px 0` (a border that sticks), the pinned-column scroll shadow (a gradient). Focus is an `outline` (`focus-ring`), not a shadow |

**Dark:** only the Card and the two table boxes turned their shadow off. Everything else kept the same black shadow in Dark, where 5–10% black on a dark page barely shows.

## Gaps

1. **No tokens.** The shadow for a role lived in each component, so one kind of box had several values: menus were `md` (dropdown) or `lg` (select, submenu, autocomplete) or `xl` (notifications, chart tooltip).
2. **Dark was handled inside components** (`dark:shadow-none` three times), against [usage](../00-rules/usage.md) rule 5.
3. **`check:scales` didn't see shadows.** Any step or hand-typed value passed.
4. **A dead override.** The office layout says `tablet:shadow-none` on the main panel, but the sidebar's `tablet:peer-data-[variant=inset]:shadow-sm` is more specific and wins, so the panel kept its shadow.

## Decisions

1. **Primitives named after the CSS property, then the step**, like `--font-size-sm`: `--box-shadow-xs`, `sm`, `lg`, `xl`, plus `--box-shadow-none`. The values are Tailwind's own. `md` and `2xl` are dropped: nothing in the product needs them once menus share one level.
2. **Semantic roles in one group, `box-shadow`**, following the surfaces in [color](../02-semantic/color.md):

   | Role | Light | Dark | Replaces |
   |---|---|---|---|
   | `surface` | `xs` | `none` | the 6 `shadow-xs`, plus the phone column and the main panel (`sm`) |
   | `surface-hover` | `sm` | = | the 3 hover lifts |
   | `control` | `sm` | = | remove buttons, selected segment, SOS, map chip, switch thumb |
   | `raised` | `lg` | = | every menu and popover, the chart tooltip, panels over the map |
   | `modal` | `xl` | = | AlertDialog, Sheet |

   `surface` and `raised` reuse the surface words, so `bg-surface` goes with `shadow-surface` and `bg-raised` with `shadow-raised`. `hover` is the existing state word.
3. **Dark: only `surface` changes.** Cards go flat in Dark, which the code already did for three of them. The higher roles keep the same black shadow: they sit over other content and the 10% layer still shows a little. Stronger Dark shadows are an open question, not done here.
4. **Classes use Tailwind's word**: `--box-shadow-raised` → `shadow-raised`, like `--border-radius-lg` → `rounded-lg`. The map is an `@theme inline` block at the end of `elevation.css`.
5. **Focus stays in Dimension.** The ring is an `outline` with its own width and offset, not a `box-shadow`, so it isn't elevation in code. In Figma it may become an effect style at the sync.

## Decided while building

- **`--box-shadow-none` is `0 0 #0000`, not `none`.** Tailwind draws `ring-*` and the shadow in one `box-shadow`; `none` inside that list makes the whole property invalid, and the Card's 1px ring vanished in Dark. A zero layer keeps it, the same value as Tailwind's `shadow-none`.
- **Tailwind's own steps stay for brand art.** Mapping `shadow-lg` onto a token (`var(--box-shadow-lg)`) stops Tailwind from finding the color inside, so the landing page's colored shadows (`shadow-lg shadow-[color-mix(…)]`) would turn black. The product can't use them: `check:scales` fails on a raw `shadow`, `shadow-xs` … `shadow-2xl`, `drop-shadow-*` or a hand-typed `shadow-[…]` outside Storybook and brand art. An inset 1px line in a border color (the roles matrix head) is allowed: it's a border.
- **The sidebar `outline` button** draws its 1px edge with `ring-thin ring-default` instead of `shadow-[0_0_0_1px_…]`. Same pixels.
- **SelectMenu lost its `shadow-lg` override**: the dropdown it builds on is `shadow-raised` now.
- **Visual changes** (computed `box-shadow`, checked in the browser on /ar/overview and /ar/vehicles with a menu open):

  | Where | Before | After |
  |---|---|---|
  | Dropdown menus (filters, user menu, row actions) | `md` `0 4px 6px -1px, 0 2px 4px -2px` (10%) | `lg` `0 10px 15px -3px, 0 4px 6px -4px` (10%) |
  | Overview map legend (laptop) | `md` | `lg` |
  | Notification popover, chart tooltip | `xl` `0 20px 25px -5px, 0 8px 10px -6px` | `lg` |
  | Sheet | `lg` | `xl` |
  | Switch thumb | `0 1px 2px rgb(0 0 0 / .25)` | `sm` `0 1px 3px 0, 0 1px 2px -1px` (10%) |
  | Office main panel (tablet and up), driver phone column (wide screens) | `sm` `0 1px 3px 0, 0 1px 2px -1px` | `xs` `0 1px 2px 0 rgb(0 0 0 / .05)`; in Dark: `sm` → none |
  | Chat bubbles, chat date chip, maintenance list items, in Dark | `xs` (5% black) | none |

  Everything else renders the same value as before, in Light and Dark.
- **Storybook**: Foundations › Primitives › box-shadow (each step on a card) and Foundations › Semantic › Elevation › box-shadow (each role on its surface in Light and Dark side by side, then the token table).

## Open

- **New words** for [naming](../00-rules/naming.md) rule 8: `control` and `modal` as roles, used only with `box-shadow`. The naming page was being edited in parallel, so they aren't in its word list yet.
- **Map markers** keep their inline ring and `0 1px 4px rgb(0 0 0 / .35)`. The basemap is light in both themes, so a `map-marker` component token (with its own primitive) fits better than a role.
- **The pinned-column scroll shadow** (maintenance tables) is a gradient (`after:from-black/10`). An `overflow` role could own it if more tables pin columns.
- **The main panel's `tablet:shadow-none`** in the office layout does nothing (see Gaps 4). Remove the line, or make the panel flat on purpose.
- **Dark shadows**: menus and dialogs use the Light value. Raising the opacity in Dark would make them read better.
