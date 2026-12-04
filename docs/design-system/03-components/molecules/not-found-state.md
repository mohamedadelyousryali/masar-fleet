# not-found-state

Components · Molecule

A missing vehicle, incident or work order, said in the user's language inside the app shell, with a way back. Built on `empty-state` at `lg`.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/not-found-state.tsx`](../../../../src/components/molecules/not-found-state.tsx) | Components › Molecules › not-found-state | Not built yet | Beta |

## When to use

- The `not-found.tsx` of a detail page.

**Not for:** an error (`page-error`), no permission (`no-access`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Box | `empty-state` lg | |
| Back | Secondary button to the list | |

## Behavior and accessibility

- The back arrow flips in Arabic.

## Code

```tsx
<NotFoundState home="vehicles" />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `empty-state` | Something is empty, not missing |
