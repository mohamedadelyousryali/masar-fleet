# alert

Components · Molecule

A line or two the user must notice, tinted with its tone: a sign-in error, «الصفحة دي للعرض بس» / "You can only view this page", a reset that worked. It stays on the page.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/molecules/alert.tsx`](../../../../src/components/molecules/alert.tsx) | Components › Molecules › alert | Not built yet | Beta |

## When to use

- An error after a form was sent (`role="alert"`).
- A success that just happened (`role="status"`).
- A standing note about the page (view only, the vehicle is off the road).

**Not for:** a message that comes and goes (a toast), nothing to show (`empty-state`), an error under one field (`field`).

## Anatomy

| Part | What it is | Token |
|---|---|---|
| Box | Fill and text from the tone | `--color-bg-{tone}-solid` at 10% · `--color-text-{tone}` (neutral: `--color-bg-neutral-subtle`, `--color-text-tertiary`) |
| Icon | Optional, leading | `icon-size-sm` · `md` · `lg` by size, `currentColor` |
| Text | The message | `text-caption` (sm), `text-body` (md), inherited (lg) |

## Variants and sizes

| Tone | Use it for |
|---|---|
| `neutral` | A standing note: view only |
| `info` | A fact about the page: the vehicle is down |
| `success` | Something just worked |
| `warning` | Needs a look before going on |
| `danger` | Something failed |

| Size | Padding | Use it for |
|---|---|---|
| `sm` | 12 · 8, caption | Beside a form control |
| `md` | 12 · 8, body | Office pages and forms |
| `lg` | 16 · 12, rounded-2xl | The driver app |

## Behavior and accessibility

- Never color alone: the text says what happened, the icon helps.
- `role="alert"` reads an error at once; `role="status"` reads a success politely; a standing note has no role.
- Text comes from the dictionaries; the box follows RTL.

## Code

```tsx
<Alert tone="danger" role="alert">{t.signInFailed}</Alert>
<Alert tone="neutral" icon={<Lock />} className="mb-6">{t.access.viewOnly}</Alert>
<Alert tone="success" size="lg" role="status" icon={<CircleCheck />}>{t.pinSaved}</Alert>
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Tone` | Variant | `neutral` · `info` · `success` · `warning` · `danger` |
| `Size` | Variant | `sm` · `md` · `lg` |
| `Icon` | Boolean + Instance swap | an icon |
| `Text` | Text | text |

## Related

| Component | Pick it when |
|---|---|
| `empty-state` | There is nothing to show |
| `badge` | A one-word status inside a row |
| `field` | The error belongs to one field |
