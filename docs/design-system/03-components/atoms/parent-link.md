# parent-link

Components · Atom

The parent crumb of the top bar's breadcrumb: «الصيانة › WO-2002» / "Maintenance › WO-2002".

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/parent-link.tsx`](../../../../src/components/atoms/parent-link.tsx) | Components › Atoms › parent-link | Not built yet | Beta |

## When to use

- The first crumb on a detail page.

**Not for:** links in a page body (a plain link), a back button.

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Link | The parent's name | `--color-text-tertiary`, `--color-text-default` on hover |

## Behavior and accessibility

- On press its label holds the top bar while the parent page loads, so the bar never goes blank (`setPendingTitle`).
- A modified click (new tab) leaves the bar alone.

## Code

```tsx
<ParentLink href={`/${locale}/maintenance`} label={t.maintenance} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `header-actions` | The page's own title and actions |
