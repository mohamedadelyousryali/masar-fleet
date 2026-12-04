# separator

Components · Atom

A hairline between two groups: horizontal between sections, vertical between buttons in a toolbar.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/separator.tsx`](../../../../src/components/atoms/separator.tsx) | Components › Atoms › separator | Not built yet | Beta |

## When to use

- Between groups that belong together but read apart.

**Not for:** space alone does the job (prefer it), rows of a list (`divide-y` or `description-list`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Line | 1px | `--color-border-default` |

## Behavior and accessibility

- `role="separator"` with its orientation; never focusable.

## Code

```tsx
<Separator />
<Separator orientation="vertical" />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Orientation` | Variant | `horizontal` · `vertical` |

## Related

| Component | Pick it when |
|---|---|
| `description-list` | The rows are facts with values |
