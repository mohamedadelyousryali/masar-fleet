# select-menu

Components · Molecule

A select that opens the app's own menu instead of the browser's list: [Status: All ⌄]. `label` prefixes the value; `active` marks a filter that narrows the data.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/select-menu.tsx`](../../../../src/components/molecules/select-menu.tsx) | Components › Molecules › select-menu | Not built yet | Beta |

## When to use

- Toolbar filters (status, branch, period).
- A pick inside a form (`fieldSelect` for the 36px form size).

**Not for:** several values at once (filter chips), more than about 15 options (a search box).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Trigger | Label, value, chevron | 28px, `--color-border-default`, brand edge when `active` |
| Menu | The options, the chosen one ticked | the `dropdown-menu` popup |

## Behavior and accessibility

- Arrow keys, Enter and Esc as in a menu.
- `ariaLabel` names it when there is no visible label.
- Known gap: disabled uses `opacity-50` and Dark uses `dark:bg-transparent`; both move to tokens with the next colour pass.

## Code

```tsx
<SelectMenu label={t.status} value={status} options={opts} onChange={setStatus} active={status !== "all"} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `dropdown-menu` | The items are actions, not values |
| `segmented` | Two or three options always shown |
