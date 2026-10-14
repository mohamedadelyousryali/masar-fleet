# Brand: Petrol

Why Masar looks the way it does, and the rules for using color. The exact values are in [color.md](color.md) (generated from `src/styles/tokens/`).

> **الملخّص**
> مسار شاشة تشغيل هادئة ودقيقة. لوننا **البترولي** (`#10687f`)، بعيد عن أخضر الحالة.
> الأسطح طبقات: خلفية ← لوحة ← بطاقة، كل طبقة أفتح من اللي تحتها.
> في الوضع الداكن بنفتّح العلامة ومش بنعكسها. ألوان الحالة عمرها ما تستخدم لون العلامة.
> كل نص مهم تباينه 4.5:1 على الأقل.

## Personality

| Trait | On screen |
|---|---|
| Arabic-first | RTL is the default. Colors must read well next to dense Arabic text and Saudi plates. |
| Calm | The UI is quiet so problems are loud. Brand color is rare; strong color belongs to status and data. |
| Precise | Every color step has a measured job. Nothing is "about right". |
| Trust | The same thing always looks the same. Green always means OK. Dark mode is the same product at night. |

## Why Petrol

- Deep teal-blue: the road at dusk, Gulf water. Calm, not an alarm.
- Different from the bright blues of other fleet tools, so Masar is recognisable.
- Far from status green and info blue, so a brand button never reads as "OK".
- Readable in both modes (6.2:1 light, 7.4:1 dark).

## Surfaces

The shell is layered: **backdrop** (sidebar) → **panel** (page) → **card** → **popover**.
Higher layer = lighter, in both modes. Lightness does the work; shadows are a small extra in light mode only. Borders are solid colors, never transparent.

## Dark mode

1. A slight cool tint, not pure gray.
2. The brand is **lightened**, not flipped.
3. Status colors keep their hue and get lighter.
4. No pure black, no pure white.

## Text: four levels

| Level | Token | Use |
|---|---|---|
| Primary | `--foreground` | Headings, body, values |
| Secondary | `--foreground-secondary` | Table cells, descriptions |
| Muted | `--muted-foreground` | Labels, captions, timestamps |
| Faint | `--foreground-faint` | Placeholders, disabled only. Never for information. |

## Status

One color per meaning: success (OK), info (in progress), warning, danger, neutral (inactive/offline).
- Status **never** uses the brand color, and brand never means "OK".
- Always a label plus an icon or dot. Color is never the only signal.
- Warning text uses `--warning-text` (the fill is too light for text).
- Map markers, charts and badges use the same status tokens.

## Charts

- Fixed order: Petrol, Orange, Violet, Gold, Magenta, then "Other" gray. Never cycled.
- Color follows the entity: hiding a series doesn't repaint the others.
- Five series max; the rest fold into "Other".
- Gold is low contrast in light mode: always label it.
- Showing state (on time vs late)? Use status colors, not chart colors.
- Text is never colored by series. One y-axis per chart.

## Focus ring

`--ring` at full strength, 2px outline, 2px offset. Always visible on keyboard focus.

## Do / Don't

**Do**
- Use semantic tokens (`bg-primary`, `text-brand-text`, `bg-success-subtle`).
- One primary button per view.
- `--brand-subtle` for the selected row or active filter.
- Test both modes, in RTL, with real Arabic.

**Don't**
- No hex, `rgb()` or raw `oklch()` in components. Missing a color? Add a token.
- No status colors for decoration or chart series.
- No fixed `text-white` on a status fill or primary. Use the `-foreground` token.
- No new grays.

**Exception:** the Saudi plate keeps its official black-on-white look in both modes.
