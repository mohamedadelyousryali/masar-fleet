# page-skeleton

Components · Organism

The loading shape of a whole page: dashboard, list or detail. Not a spinner, so nothing jumps when the numbers arrive.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/organisms/page-skeleton.tsx`](../../../../src/components/organisms/page-skeleton.tsx) | Components › Organisms › page-skeleton | Not built yet | Beta |

## When to use

- A page's `loading.tsx`: `PageSkeleton` for a dashboard, `ListSkeleton` for a table page, `DetailSkeleton` for one record.
- A page with its own shape (the map, the driver app, the schedule) draws its own skeletons inside `LoadingRegion`.

**Not for:** one control waiting (`spinner`), one block inside a loaded page (`skeleton`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| `LoadingRegion` | `aria-busy`, and a hidden status with the label | `sr-only` |
| Title and line | The page title's shape | `skeleton` text · heading |
| `PageSkeleton` | KPIs (0–6), then panels | `rounded-xl`, 6 columns from desktop |
| `ListSkeleton` | Toolbar, then rows | `skeleton` control · text |
| `DetailSkeleton` | Crumb, title, main and side columns | `layout-split` |

## Behavior and accessibility

- The skeletons are hidden from screen readers; the region says "Loading…" once, from the dictionary.
- The shapes follow the page's layout tokens, so they match the page at every width.

## Code

```tsx
export default async function Loading() {
  const t = await getDictionary();
  return <ListSkeleton label={t.app.loading} />;
}

<LoadingRegion label={t.loading} className="flex flex-col gap-4">
  <Skeleton radius="2xl" className="h-20" />
</LoadingRegion>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Shape` | Variant | `dashboard` · `list` · `detail` |
| `KPIs` | Variant | `0` · `3` · `6` |

## Related

| Component | Pick it when |
|---|---|
| `skeleton` | One block waits inside a loaded page |
| `spinner` | One control waits |
