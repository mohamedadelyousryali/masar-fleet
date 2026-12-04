# stepper

Components · Molecule

A fixed path of steps in a row: done steps get a check, the current one is ringed, the rest wait in grey. Read-only.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/stepper.tsx`](../../../../src/components/molecules/stepper.tsx) | Components › Molecules › stepper | Not built yet | Beta |

## When to use

- Where a work order is in its lifecycle.

**Not for:** a wizard the user moves through with buttons (the steps are its pages), a free history (`timeline`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Step | A numbered circle and its name | 24px circle, `text-caption` |
| Line | Joins each step to the one before | 1px, brand when reached |
| Done | A check on the brand fill | `--color-bg-brand-solid`, `--color-text-on-brand` |
| Current | A ringed brand circle, medium name | `ring-medium`, `--color-text-brand` |

## Variants and sizes

| Prop | Effect |
|---|---|
| `current` | The index of the step now |
| `cancelled` | The path stopped: every step stays grey |

## Behavior and accessibility

- An `<ol>`; the current step has `aria-current="step"`.
- Below its minimum width the row scrolls sideways rather than letting labels collide.

## Code

```tsx
<Stepper steps={STEPS.map((s) => mt.flow.steps[s])} current={current} cancelled={cancelled} label={mt.flow.next} className="min-w-[26rem]" />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Steps` | Variant | 3 – 6 |
| `Current` | Variant | 1 – 6 |
| `Cancelled` | Boolean | |

## Related

| Component | Pick it when |
|---|---|
| `timeline` | The events are not a fixed path |
| `progress` | Only the share done matters, not the steps |
