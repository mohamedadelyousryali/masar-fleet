# link-pending

Components · Atom

A small dot on the link that was just clicked, until the next page opens, for slow networks.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/link-pending.tsx`](../../../../src/components/atoms/link-pending.tsx) | Components › Atoms › link-pending | Not built yet | Beta |

## When to use

- Inside a sidebar or menu `<Link>`.

**Not for:** a button action (its own `loading`), a whole page (the page skeleton).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Dot | 6px, brand | `--color-bg-brand-solid` |

## Behavior and accessibility

- Always rendered; only its opacity changes, so nothing shifts.
- Shows after 100 ms, so fast navigations never flash it. Pulses, and stops under reduced motion.
- Decorative (`aria-hidden`).

## Code

```tsx
<Link href={href}>{label}<LinkPending className="ms-auto" /></Link>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| — | — | — |

## Related

| Component | Pick it when |
|---|---|
| `spinner` | A wait inside a control or a section |
