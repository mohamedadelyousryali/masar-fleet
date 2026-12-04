# alert-dialog

Components · Molecule

A centered confirm for actions that need a second look: deactivate a user, revoke an invite. Exported as `ConfirmDialog`.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/alert-dialog.tsx`](../../../../src/components/molecules/alert-dialog.tsx) | Components › Molecules › alert-dialog | Not built yet | Beta |

## When to use

- An action that is hard or impossible to undo.

**Not for:** a form (`sheet`), information only (`alert`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Backdrop | Dims the page | `--color-bg-overlay` |
| Popup | Title, description, buttons | `--color-bg-raised`, `shadow-modal`, max 448 wide |
| Buttons | Cancel (ghost) then confirm | `danger` when `destructive` |

## Behavior and accessibility

- Focus moves into the dialog; Esc and Cancel close it; an outside click does not.
- The confirm says what happens: «إيقاف» / "Deactivate", never «تمام» / "OK".

## Code

```tsx
<ConfirmDialog open={open} onOpenChange={setOpen} title={t.deactivateTitle} description={t.deactivateBody} confirmLabel={t.deactivate} cancelLabel={t.cancel} destructive onConfirm={deactivate} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `sheet` | The user has to fill something in |
