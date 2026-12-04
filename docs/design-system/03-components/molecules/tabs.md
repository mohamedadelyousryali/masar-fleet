# tabs

Components · Molecule

Sections of the same page under one line: «الجاري · الدورية · السجل» / "Active · Preventive · History". The selected tab sits on a brand underline.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/tabs.tsx`](../../../../src/components/molecules/tabs.tsx) | Components › Molecules › tabs | Not built yet | Beta |

## When to use

- Two to five sections of one page, each a whole view.
- The section lives in the URL (`<Link>`, `aria-current="page"`), so Back and shared links work.

**Not for:** switching how the same data is shown (`segmented`), filters (`filter-chip`), going to another page in the app (the sidebar).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Bar | A flex row with a bottom border around the tabs | `--color-border-default` |
| Tab | Label and an optional count `badge` | `text-body`, padding 12 · 8 |
| Underline | The selected tab's 2px line over the bar's border | `--color-border-brand`, `border-medium` |

## Variants and sizes

`tabClass(active)` is the only API: one look, one size.

| State | Text | Underline |
|---|---|---|
| default | `--color-text-tertiary` | transparent |
| hover | `--color-text-default` | transparent |
| selected | `--color-text-default`, medium | `--color-border-brand` |
| focused | `focus-ring-inset`, keyboard only | |

## Behavior and accessibility

- A tab that switches a panel on the page is a `<button role="tab" aria-selected>` inside `role="tablist"`.
- Tabs scroll sideways on a phone; labels never wrap.
- The order follows the reading direction.

## Code

```tsx
<nav className="flex gap-1 border-b" aria-label={t.sections}>
  <Link href={base} aria-current={tab === "active" ? "page" : undefined} className={tabClass(tab === "active")}>{t.active}</Link>
</nav>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Selected` | Variant (on `_Tab`) | `false` · `true` |
| `State` | Variant (on `_Tab`) | `default` · `hover` · `focused` |
| `Count` | Boolean | the badge |

## Related

| Component | Pick it when |
|---|---|
| `segmented` | The same content, shown another way |
| `filter-chip` | Several filters can be on together |
