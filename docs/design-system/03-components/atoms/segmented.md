# segmented

Components · Atom

A switch between two or three views of the same thing: «خريطة | لستة» / "Map | List", «الشحنات | حسب العربية» / "Shipments | By vehicle". One segment is always on.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/segmented.tsx`](../../../../src/components/atoms/segmented.tsx) | Components › Atoms › segmented | Not built yet | Beta |

## When to use

- The same data shown another way, and the user picks one: map or list, a day or a week.
- Two or three options, short words.

**Not for:** filters that can be on together (`filter-chip`), going to a different page with different content (tabs or links), more than three options (`select-menu`), a setting that is on or off (`switch`).

## Anatomy

```
┌────────────────────────┐
│ [▣ Map ]   List        │   track · segments · the active one is filled
└────────────────────────┘
```

| Part | What it is | Token |
|---|---|---|
| Track | The edge around the segments | `--color-bg-surface`, `--color-border-default`, `rounded-lg`, padding `0.5` |
| Segment | One option: optional icon, then the label | `h-6`, `rounded-md`, `text-caption` |
| Active segment | The view on screen now | `--color-bg-neutral-subtle`, `--color-text-default`, medium |

`segmentedClass` draws the track and `segmentClass(active)` each segment, so a segment can be a `<button>` or a `<Link>`.

## States

| State | Background | Text |
|---|---|---|
| off · `default` | — | `--color-text-tertiary` |
| off · `hover` | — | `--color-text-default` |
| on (`active`) | `--color-bg-neutral-subtle` | `--color-text-default`, medium |
| `focused` | `focus-ring`, keyboard only | |
| `disabled` | — | `--color-text-disabled` |

## Behavior and accessibility

- **The thumb slides.** One shape sits behind the active segment and slides to the next one in 300 ms (Map → List). It is CSS only: the active segment is an anchor (`anchor-name: --segment`), the track's `::before` is drawn on it, and each track scopes the name (`anchor-scope`) so two switches on a page don't mix. It works for buttons and for links. Reduced motion: no slide. A browser without anchor positioning shows the tint on the active segment, with no slide.

- **Button or link.** Local state: each segment is a `<button aria-pressed>` inside a `role="group"` with an `aria-label`. The view in the URL: each segment is a `<Link>`, and the active one has `aria-current="page"`.
- **Screens:** the same size everywhere; on touch screens each segment's invisible hit area grows to `--control-touch-target`.
- **RTL:** the order follows the reading direction: the first option is on the right in Arabic.
- **Themes:** semantic tokens only, the same in Light and Dark.

## Content

One or two words, the same kind in each segment (all nouns): «خريطة | لستة» / "Map | List". An icon may help, never replace the label.

## Do / Don't

| Do | Don't |
|---|---|
| Two or three segments | Four or more, or long labels that wrap |
| Keep the same content, change how it is shown | Use it to move between unrelated pages |
| `aria-pressed` on button segments | Color as the only sign of the active one |

## Code

| Export | Type | Description |
|---|---|---|
| `segmentedClass` | `string` | The track's classes, on the wrapper (`div role="group"` or `nav`) |
| `segmentClass(active)` | `(active: boolean) => string` | One segment's classes, on a `<button>` or a `<Link>` |

```tsx
<div role="group" aria-label={t.view} className={segmentedClass}>
  <button type="button" aria-pressed={view === "map"} className={segmentClass(view === "map")} onClick={() => setView("map")}><Map />{t.map}</button>
  <button type="button" aria-pressed={view === "list"} className={segmentClass(view === "list")} onClick={() => setView("list")}><List />{t.list}</button>
</div>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Segments` | Variant | `2` · `3` |
| `Selected` | Variant | `1` · `2` · `3` |
| `State` | Variant (on `_Segment`) | `default` · `hover` · `focused` · `disabled` |
| `Icon` | Boolean + Instance swap (on `_Segment`) | an icon |
| `Label` | Text (on `_Segment`) | text |

`_Segment` is a private part: it has no page of its own.

## Related

| Component | Pick it when |
|---|---|
| `filter-chip` | Several options can be on at the same time |
| `select-menu` | More than three options |
| `switch` | One setting, on or off |
