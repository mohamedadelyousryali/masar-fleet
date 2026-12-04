# page-error

Components · Molecule

An office page that failed (used by `error.tsx` files): what happened, Try again, and a reference code for support. Built on `empty-state` in the danger tone.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/page-error.tsx`](../../../../src/components/molecules/page-error.tsx) | Components › Molecules › page-error | Not built yet | Beta |

## When to use

- Every office route's `error.tsx`.

**Not for:** a failed action on a working page (`alert`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Box | `empty-state` lg, danger icon, `role="alert"` | |
| Code | Next's error digest, mono, LTR | `text-caption` tertiary |
| Retry | Secondary button | |

## Behavior and accessibility

- Read at once by screen readers.
- Logs the error to the console.

## Code

```tsx
<PageError error={error} retry={reset} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `not-found-state` | The record doesn't exist |
