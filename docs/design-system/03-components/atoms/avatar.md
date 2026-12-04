# avatar

Components · Atom

A person as a circle: their photo, or the first letters of their name on the brand color. Decorative next to the name it belongs to.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/avatar.tsx`](../../../../src/components/atoms/avatar.tsx) | Components › Atoms › avatar | Not built yet | Beta |

## When to use

- Beside a person's name: message threads, the signed-in user.

**Not for:** a person with no name shown next to it (write the name), a vehicle (its plate).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Circle | The photo or the letters | `rounded-full` |
| Letters | The first letter of the first one or two words | `text-label` (sm), `text-body-strong` (md, lg) |

## Variants and sizes

| Size | Diameter | Use it for |
|---|---|---|
| `sm` | 24 | Dense rows |
| `md` | 32 | The signed-in user |
| `lg` | 36 | Message threads |

| Variant | Fill | Use it for |
|---|---|---|
| `subtle` | `--color-bg-brand-subtle`, brand text | Lists of people |
| `solid` | `--color-bg-brand-solid`, on-brand text | The signed-in user |

## Behavior and accessibility

- `aria-hidden`: the name written beside it is what screen readers read.
- Arabic names give Arabic letters.

## Code

```tsx
<Avatar name={driverName} size="lg" />
<Avatar name={userName} letters={1} variant="solid" />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `sm` · `md` · `lg` |
| `Variant` | Variant | `subtle` · `solid` |
| `Type` | Variant | `initials` · `image` |

## Related

| Component | Pick it when |
|---|---|
| `badge` | A status next to the person |
