# filter-chip

Components · Atom

A pill that turns one filter on or off: «صيانة وقائية» / "Preventive maintenance", «الخريطة الحية» / "Live map". Several chips side by side filter one list.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/filter-chip.tsx`](../../../../src/components/atoms/filter-chip.tsx) | Components › Atoms › filter-chip | Not built yet | Beta |

## When to use

- Quick filters above a list, a chart or the map, where each one is on or off on its own.
- A filter the user wants to see at a glance, not hidden in a menu.

**Not for:** switching between two or three views of the same thing (`segmented`), a status label nobody clicks (`badge`), an action (`button`), more than six or seven filters (a `select-menu` or a filter sheet).

## Anatomy

```
( ◎ icon  Label )      pill · leading icon optional
```

| Part | What it is | Token |
|---|---|---|
| Container | The pill: edge, fill, hit area | `--control-height-sm`, `rounded-full`, `--border-width-thin` |
| Icon | Optional, before the label | `--control-icon-size-sm`, `currentColor` |
| Label | The filter's name | `text-caption`, medium when on |

## States

| State | Background | Text | Border |
|---|---|---|---|
| off · `default` | — | `--color-text-secondary` | `--color-border-default` |
| off · `hover` | `--color-bg-surface-hover` | `--color-text-default` | `--color-border-default` |
| off · `pressed` | `--color-bg-surface-pressed` | `--color-text-default` | `--color-border-default` |
| on (`active`) | `--color-bg-brand-subtle` | `--color-text-brand` | `--color-border-brand` |
| `focused` | `focus-ring`, keyboard only | | |
| `disabled` | — | `--color-text-disabled` | `--color-border-subtle` |

There is no `loading`: a chip filters at once.

## Behavior and accessibility

- **Two ways to build it.** Local state: `<FilterChip active onClick>`, a toggle button with `aria-pressed`. The filter in the URL: `<Link className={chipClass(active)}>`, so the page can be shared and Back works.
- **Screens:** 28 tall everywhere; on touch screens the invisible hit area grows to `--control-touch-target` (44).
- **RTL:** the icon is leading, so it sits on the right in Arabic. Chips wrap to the next line; they never scroll sideways.
- **Keyboard:** Tab to a chip, Space or Enter to toggle. A screen reader says "Preventive maintenance, toggle button, pressed".
- **Never color alone:** the on chip is also medium weight, so it reads without the tint.

## Content

The filter's name, a noun, two or three words: «متأخرة» / "Overdue", not «اعرض المتأخر» / "Show overdue". A count, when it helps, goes after the name: «متأخرة ٣» / "Overdue 3".

## Do / Don't

| Do | Don't |
|---|---|
| One chip per independent filter | Chips that switch views (use `segmented`) |
| `chipClass` on a `<Link>` when the filter is in the URL | `router.push` from a chip's `onClick` |
| Wrap to a new line on a phone | A row that scrolls sideways with hidden chips |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `active` | `boolean` | — | The filter is on. Sets `aria-pressed` |
| `disabled` | `boolean` | `false` | The filter can't be used right now |
| `children` | `ReactNode` | — | The label, from the dictionary; an icon may come first |

```tsx
<FilterChip active={kind === "fuel"} onClick={() => setKind("fuel")}>{t.fuel}</FilterChip>
<Link href={`?type=preventive`} className={chipClass(type === "preventive")}><Wrench />{t.preventive}</Link>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Selected` | Variant | `false` · `true` |
| `State` | Variant | `default` · `hover` · `pressed` · `focused` · `disabled` |
| `Leading icon` | Boolean + Instance swap | an icon |
| `Label` | Text | text |

Height binds to `control/height-sm`, padding to `control/padding-x-sm`, gap to `control/gap-sm`.

## Related

| Component | Pick it when |
|---|---|
| `segmented` | Exactly one of two or three views is shown at a time |
| `badge` | The pill only says something; nobody clicks it |
| `select-menu` | More than six or seven options, or one choice out of many |
