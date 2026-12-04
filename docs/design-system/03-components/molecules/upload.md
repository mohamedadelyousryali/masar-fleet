# upload

Components · Molecule

A dashed box the user drops a file on, or clicks to pick one. It turns brand while a file is dragged over it.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/upload.tsx`](../../../../src/components/molecules/upload.tsx) | Components › Molecules › upload | Not built yet | Beta |

## When to use

- An import step (a CSV of shipments or fuel) at `lg`.
- A file inside a form (a document's PDF) at `md`.

**Not for:** attaching photos to a note (a small button), showing a file already picked (its name and Replace).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Box | The dashed edge and the hit area | `border-medium border-dashed`, `rounded-xl` |
| Icon | Upload | `size-8` (lg), `icon-size-xl` (md) |
| Title | What to drop | `text-body-large` medium (lg), `text-body` (md) |
| Hint | Types and size | `text-body` (lg), `text-caption` (md) |

## Variants and sizes

| State | What changes |
|---|---|
| hover | `--color-bg-neutral-subtle` tint |
| drag over | `--color-border-brand`, brand tint |
| focused | `focus-ring` while the hidden input has keyboard focus |
| error (`invalid`) | danger edge; the error line goes under the box |

## Behavior and accessibility

- A `<label>` around a hidden `<input type="file">`: a click, Enter or Space opens the picker.
- One file at a time; `accept` limits the picker.

## Code

```tsx
<Upload accept=".csv,text/csv" title={t.dropTitle} hint={t.dropHint} onFile={(f) => void onFile(f)} />
<Upload size="md" accept="application/pdf,.pdf" title={te.drop} hint={t.fileHint} invalid={!!fileErr} onFile={pick} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `md` · `lg` |
| `State` | Variant | `default` · `hover` · `drag over` · `focused` · `error` |
| `Title` · `Hint` | Text | text |

## Related

| Component | Pick it when |
|---|---|
| `field` | The file is one field among others, with its error under it |
