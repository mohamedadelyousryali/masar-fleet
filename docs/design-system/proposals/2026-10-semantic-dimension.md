# Proposal: semantic Dimension

| | |
|---|---|
| **Status** | Done. Built on `ds/semantic`; [02-semantic/dimension.md](../02-semantic/dimension.md) describes the result. Border-width names and steps were later replaced by [2026-10-spacing-and-border-width.md](2026-10-spacing-and-border-width.md) (thin · medium · thick; the invalid ring is `medium`) |
| **Branch** | `ds/semantic` |
| **Tier** | 02 · Semantic › Dimension *(one mode: Value)* |
| **Rules** | [00-rules/naming.md](../00-rules/naming.md) |

---

## In one minute

Dimension holds the sizes that **don't** change with the screen. The ones that do are in [Responsive](../02-semantic/responsive.md).

Today it has two groups, `spacing` and `radius`. Both are closed scales and both are used well. But three kinds of size are still typed by hand in the components, with no token behind them:

| What | Today | Problem |
|---|---|---|
| **Icon size** | `size-3` · `size-3.5` · `size-4` · `size-5` · `size-6` on icons | Nothing says which size an icon should be. The same spot uses 16 on one page and 14 on another |
| **Focus ring** | `ring-3` in 14 places, `ring-2` in 9, colors at 30%, 40%, 50% and 100% | Focus looks different from one component to the next, and a see-through ring can drop below the 3:1 that WCAG asks for |
| **Border width** | `border` · `border-2` · `border-4` · `ring-1…4` | The allowed list (0 to 4) exists only inside `check:scales`. It's not in the docs, Storybook or Figma |

This proposal adds what's missing, so every size on the screen comes from a token.

| | Today | After |
|---|---|---|
| Groups | `spacing` 31 · `radius` 9 | `spacing` 31 · `border-radius` 9 · `border-width` 5 · `icon-size` 5 · `focus` 2 |
| Doc tables | Figma · CSS · Utility · Alias | `Token \| Value \| Used for`, generated from the CSS like Color |

---

## spacing · 31 (no change)

Values stay. Only the doc changes: one generated table, `Token | Value | Used for`. *Used for* comes from the comments already in the CSS: steps 0–24 are "padding, gap and sizes", steps 28–96 are "sizes only (sidebar, panels, empty states)".

## border-radius · 9 (renamed from radius)

Values stay. The group is named after the CSS property, like `border-width`: `--border-radius-lg`, Figma `border-radius/lg`. The class stays `rounded-lg`. The two steps without a *Used for* get one from where they're used today (`rounded-sm`, `rounded-none`).

## icon-size · 5 (new)

| Token (Figma) | CSS | Class | Value | Used for |
|---|---|---|---|---|
| `icon-size/xs` | `--icon-size-xs` | `icon-size-xs` | `spacing/3` · 12px | Inside badges and chips |
| `icon-size/sm` | `--icon-size-sm` | `icon-size-sm` | `spacing/3.5` · 14px | Next to small text: table cells, captions |
| `icon-size/md` | `--icon-size-md` | `icon-size-md` | `spacing/4` · 16px | The default: buttons, menus, inputs, sidebar |
| `icon-size/lg` | `--icon-size-lg` | `icon-size-lg` | `spacing/5` · 20px | Page headers, empty states, driver app |
| `icon-size/xl` | `--icon-size-xl` | `icon-size-xl` | `spacing/6` · 24px | Feature tiles, large empty states |

- These are the five sizes the app already uses on icons (16px is used 135 times, 14px 49, 20px 41, 12px 23, 24px 15).
- Each one aliases a spacing step, so it stays on the scale.
- `icon-size-md` sets width and height together. Controls keep `--control-icon-size` from Responsive, which switches to 20px on Mobile.
- Only icons move. `size-4` on a dot, an avatar or a checkbox stays as it is.

## focus · 2 (new)

| Token (Figma) | CSS | Value | Used for |
|---|---|---|---|
| `focus/width` | `--focus-width` | `border-width/2` · 2px | Thickness of the focus ring |
| `focus/offset` | `--focus-offset` | `border-width/2` · 2px | Gap between the control and its ring |

One utility, `focus-ring`, draws every focus the same way: a 2px solid ring in `border/focus`, 2px away from the control. The color comes from [Color](../02-semantic/color.md); the sizes come from here.

## border-width · 5 (new)

| Token (Figma) | CSS | Value | Used for |
|---|---|---|---|
| `border-width/0` | `--border-width-0` | `number/0` · 0px | No border |
| `border-width/1` | `--border-width-1` | `number/1` · 1px | Every default border and divider (`border`) |
| `border-width/2` | `--border-width-2` | `number/2` · 2px | Selected tab underline, strong outline, focus |
| `border-width/3` | `--border-width-3` | `number/3` · 3px | Not used after the focus change |
| `border-width/4` | `--border-width-4` | `number/4` · 4px | Colored edge stripe on alerts and cards |

The list is the one `check:scales` already enforces. Like `spacing` and `radius`, each step aliases a `number`.

---

## Visible changes

| Change | Where you'll see it |
|---|---|
| Focus ring becomes one style | Every keyboard focus: buttons, inputs, menu items, sidebar, switches. Today's soft 3px halo becomes a crisp 2px ring with a 2px gap |
| Nothing else | Icon sizes keep their current pixel size. Spacing, radius and borders don't change |

## Decisions

1. **Icon sizes:** add `icon-size` and move every icon to it. Yes.
2. **Focus:** one 2px solid ring with a 2px gap for everything. Yes.
3. **Border width:** add `border-width`. Yes, as a Dimension group that aliases `number` (first built as a primitive, then moved).

## Not in this proposal

| What | Where it goes |
|---|---|
| Shadows | Their own collection, Elevation |
| Sidebar and panel widths | Component tokens, when we build the Sidebar component |
| Breakpoints and container widths (`max-w-md` …) | Responsive, when we review it |
| Layers (`z-10`, `z-50`, `z-[60]`) | Their own group later, with Elevation |

## How it gets built

1. `semantic/dimension.css`: add `border-width`, `icon-size` and `focus`.
2. Codemod: icons only (lucide components) from `size-N` to `icon-size-*`, and every focus style to `focus-ring`.
3. `cn()` learns the new utilities so they merge correctly.
4. Docs: `dimension.md` generated from the CSS. Storybook: stories `spacing`, `radius`, `border-width`, `icon-size`, `focus`. `check:names` keeps the three in step.
5. Check: computed sizes of every icon before and after (they must not change), and screenshots of focus on the main controls.

## Decided while building

- **Big icons stay on spacing.** 25 icons are 28px or larger, mostly the driver app's result screens and the import upload area. They're illustrations, not UI icons, so they keep `size-7` … `size-20`.
- **Rows focus inside.** Table rows and full-width list items use `focus-ring-inset`, so the ring isn't clipped by the table.
- **Danger keeps the focus color.** The destructive button and the danger badge drew a red focus ring; now every focus is `border/focus`, so focus always looks the same.
- **`border-width/3` stays** for the invalid-input ring (`aria-invalid:ring-3`).
- **The drop-zone highlight isn't focus.** The note composer's drag-over ring (`ring-3 ring-focus/40`) stays as it is.
- **Border width is semantic, not a primitive.** It has the same shape as `spacing` and `radius`: named steps that alias `number`. So it lives in Dimension and `--border-width-2` = `var(--number-2)`. The values are rem now (`number/1` = 0.0625rem), so at the default font size they're the same 1–4px.
- **`radius` became `border-radius`**, named after the CSS property like `border-width`. A connection block (`@theme inline`) keeps the classes `rounded-*`.
- **Half steps keep `_` in Figma too.** `--spacing-1_5` is `spacing/1_5` in Figma, so the name is the same in both (rule 7). A CSS variable can't hold a `.`; Tailwind turns `p-1.5` into `--spacing-1_5`.
