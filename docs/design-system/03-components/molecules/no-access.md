# no-access

Components · Molecule

`NoAccess`: a page the user's role can't open, said kindly, with the way back to their own Home. `ViewOnlyNote`: one line above a page the role can see but not change.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/no-access.tsx`](../../../../src/components/molecules/no-access.tsx) | Components › Molecules › no-access | Not built yet | Beta |

## When to use

- `NoAccess` from a page's permission gate.
- `ViewOnlyNote` at the top of a read-only page.

**Not for:** a signed-out visitor (the sign-in page).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| `NoAccess` | `empty-state` lg with an h1 and Home | |
| `ViewOnlyNote` | `alert` neutral with a lock | |

## Behavior and accessibility

- Server components: they read the signed-in user and the dictionary.

## Code

```tsx
{!gate ? <NoAccess /> : null}
{!gate.canAct && <ViewOnlyNote />}
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `not-found-state` | The record is missing, not forbidden |
