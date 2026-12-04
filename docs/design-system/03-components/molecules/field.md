# field

Components · Molecule

A label over its control, then a hint or the error. The whole field is a `<label>`, so a click on the label focuses the control. `FieldGroup` labels a group of controls with a fieldset and legend.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/field.tsx`](../../../../src/components/molecules/field.tsx) | Components › Molecules › field | Not built yet | Beta |

## When to use

- Every text input, textarea or picker in a form.
- `FieldGroup` for chips, radios or a set of buttons that answer one question.

**Not for:** a search box in a toolbar (the input alone with an `aria-label`), a switch with its own label (`switch`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Label | What to type | `font-medium`, `text-body` |
| Action | An optional link at the end of the label row | `text-caption`, `--color-text-brand` |
| Control | Input, Textarea, SelectMenu | its own atom |
| Hint | One line under the control | `text-caption`, `--color-text-tertiary` |
| Error | Replaces the hint | `text-caption`, `--color-text-danger`, `role="alert"` |

## Variants and sizes

One look. The control brings its own size and states; the field only lays them out with a 6px gap.

## Behavior and accessibility

- The label wraps the control, so the control needs no `id`.
- The error replaces the hint and is read at once. Pass `invalid` to the control too.
- Label, hint and error come from the dictionaries.

## Code

```tsx
<Field label={t.email} hint={t.emailHint} error={state?.error}>
  <Input name="email" type="email" invalid={!!state?.error} />
</Field>
<FieldGroup label={mt.system}>{/* chips */}</FieldGroup>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Label` | Text | text |
| `Action` | Boolean | a link |
| `Hint` · `Error` | Boolean + Text | text |
| `Control` | Instance swap | Input · Textarea · Select |

## Related

| Component | Pick it when |
|---|---|
| `input` | The control alone |
| `alert` | An error about the whole form |
