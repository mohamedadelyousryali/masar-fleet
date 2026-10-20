# input

Components · Atom

A single-line text field: names, references, emails, phone numbers, dates, amounts, search. It draws the box and says when the value is invalid; the label, hint and error text belong to the Field molecule.

| Code | Storybook | Figma | Status |
|---|---|---|---|
| [`src/components/atoms/input.tsx`](../../../../src/components/atoms/input.tsx) | Components › Atoms › input | Not built yet (old `Input` set 31:98 drifted) | Beta |

## When to use

- **One line of free text** the user types: a customer name, a reference, a note title.
- **Values with a keyboard of their own:** `email`, `tel`, `number`, `date`, `time`, `password`, `search`. Pick the `type`, and `inputMode` for numbers on phones.
- **Search over a list or table**, with a `leadingIcon`.

## When not to use

| Instead of an input | Use |
|---|---|
| Text that can run to several lines (a reason, a note) | `textarea` |
| A choice from a known list | `select-menu` |
| One of two or three options | `segmented`, radio group |
| On / off | `switch`, checkbox |
| A value the user can't change, shown as text | Plain text, or `readOnly` when it must be copyable inside a form |

## Anatomy

```
 ┌──────────────────────────────────────────┐
 │ [⌕]  Value or placeholder           [👁] │
 └──────────────────────────────────────────┘
   ↑      ↑                             ↑
 leading  native <input>              trailing (icon or one icon button)
```

| Part | What it is | Token |
|---|---|---|
| Box | The native `<input>`: border, fill, corner | `--color-border-control`, `--color-bg-surface`, `--control-border-radius` |
| Value | The typed text | `--color-text-default`, text style `body` |
| Placeholder | A hint of the format, never the label | `--color-text-placeholder` |
| Leading icon | Says what the field is for (search, phone). Start edge: right in Arabic | `--color-icon-tertiary`, `--control-icon-size` |
| Trailing icon | An icon, or one icon button (show password, clear). End edge | `--color-icon-tertiary`, `--control-icon-size` |

## Variants and tones

An input has one look, so it has no `variant` and no `tone`. Red comes only from the `error` state.

| Variant | Tone | Use it for |
|---|---|---|
| — | — | Every text field |

## Sizes

| Size | Height | Padding | Icon | Text style | Use it for |
|---|---|---|---|---|---|
| `sm` | 28 (`h-7`) | `--spacing-2` | `--icon-size-sm` | `caption` | Table toolbars, cells being edited, filters next to 28px selects |
| `md` (default) | 32 · 40 · 44 (`--control-height`) | `--control-padding-x` | `--control-icon-size` | `body` | Every office form |
| `lg` | 40 · 44 · 48 (`--control-height-lg`) | `--spacing-3` | `--control-icon-size` | `body` | Sign-in, forgot password, reset, accept invite |
| `xl` | 56 (`h-14`) | `--spacing-4` | `--icon-size-lg` | `body-large` | The driver app: phone, PIN, code, odometer |

Corners: `sm` `--border-radius-lg`; `md` and `lg` `--control-border-radius`; `xl` `--border-radius-2xl`, like the driver cards. With an icon, the text moves in by padding + icon + `--control-gap` (or the size's own gap).

## States

| State | Background | Text | Border | Icon |
|---|---|---|---|---|
| `default` | `--color-bg-surface` | `--color-text-default`; placeholder `--color-text-placeholder` | `--color-border-control` | `--color-icon-tertiary` |
| `hover` | `--color-bg-surface` | same | `--color-border-control-hover` | same |
| `focused` | `--color-bg-surface` | same | `--color-border-focus` + `focus-ring` (`--focus-width`, `--color-border-focus`) | same |
| `error` (`aria-invalid`) | `--color-bg-surface` | same | `--color-border-danger` (kept on hover and focus, ring added on focus) | same |
| `readOnly` | `--color-bg-sunken` | `--color-text-default` | `--color-border-default` | same |
| `disabled` | `--color-bg-sunken` | `--color-text-disabled` | `--color-border-subtle` | `--color-icon-disabled` |

There is no `pressed` (typing is the action) and no `loading` (the form or the button says it).

## Behavior

- **Screens:** `md` and `lg` follow `--control-height`, `--control-padding-x` and `--control-icon-size`, so they grow below 64rem and 48rem with no breakpoint classes. `xl` is 56 everywhere.
- **Themes:** Light and Dark come from the semantic tokens; there is no `dark:` class.
- **RTL:** logical padding and slots only (`ps`/`pe`, `start-0`/`end-0`). The leading icon sits on the right in Arabic.
- **Numbers inside Arabic:** phone numbers, emails, URLs, amounts, codes and plates run left to right but sit at the form's start edge (right in Arabic), under their label. The input gets `dir="ltr"` (on its own for `email`, `tel`, `url`, `number`; pass it for codes and references), and inside an RTL page an LTR input aligns its text to the end, which is the right. Never mirror digits; never add `text-start` to an LTR input (it pushes the value to the left).
- **Width:** `w-full` by default. `className` sizes the whole field (it goes on the wrapper when there are icons): `w-28` for a short amount, `w-auto` beside a button.
- **Long text:** scrolls inside the box; it never wraps or grows.

## Accessibility

| | |
|---|---|
| Role | Native `<input>` of the given `type`, so the right keyboard and autofill come for free |
| Label | Always a visible label (Field molecule, or a wrapping `<label>`). A search field with no visible label gets `aria-label` or an `sr-only` label. The placeholder is never the label |
| Keyboard | Tab in and out; an icon button in the trailing slot is its own tab stop |
| Screen reader | Reads the label, the value, "invalid entry" with `invalid`, and the error text through `aria-describedby` (set by the Field molecule) |
| Contrast | Text 4.5:1 and placeholder 4.65:1 (Light) / 6.27:1 (Dark) on `--color-bg-surface`; focus ring 3:1. `--color-border-control` is 4.65:1 (Light) / 6.27:1 (Dark) at rest and `--color-border-control-hover` 7.16:1 / 10.57:1 under the pointer, so the edge alone passes the 3:1 that WCAG 1.4.11 asks of a control |
| Touch target | `md` is 44 on mobile; `lg` and `xl` are taller. An icon button in the slot is at least `--control-touch-target` |

## Content

| | Arabic | English |
|---|---|---|
| Placeholder | The format, short: «05x xxx xxxx»، «دوّر بالنمرة» | The format, short: "name@company.sa", "Search plates" |
| Avoid | A placeholder that repeats the label, or says «اكتب هنا» | "Enter text here", instructions that vanish once typing starts |

The placeholder and every label come from `ar.json` / `en.json` through props, never from the component.

## Do / Don't

| Do | Don't |
|---|---|
| Put the label above in a Field, and the error text under it | Use the placeholder as the label |
| Use `invalid` with an error text that says what is wrong | Color the border red with no text |
| Use `type="tel"` / `"email"` / `"number"` and let it set `dir="ltr"` | Add `text-start` to an LTR input inside Arabic |
| Put one icon button (show password) in `trailingIcon` | Put a leading and a trailing icon that say the same thing |
| Use `readOnly` for a value that must be copied | Use `disabled` for a value the user needs to read |

## Code

| Prop | Type | Default | Description |
|---|---|---|---|
| `size` | `"sm" \| "md" \| "lg" \| "xl"` | `"md"` | Height and density |
| `leadingIcon` | `ReactNode` | — | Icon at the start edge |
| `trailingIcon` | `ReactNode` | — | Icon, or one icon button with its own `aria-label`, at the end edge |
| `invalid` | `boolean` | `false` | Sets `aria-invalid="true"` |
| `disabled` | `boolean` | `false` | Native `disabled` |
| `readOnly` | `boolean` | `false` | Native `readonly`: sunken fill, still focusable and copyable |
| `type`, `dir`, `value`, … | native `<input>` props | — | Passed through. `email`, `tel`, `url`, `number` default to `dir="ltr"` |
| `className` | `string` | — | On the input, or on the wrapper when there are icons |

`inputFieldClass` exports the field look without a size, for a textarea or a picker button that must match.

```tsx
// In a form (the Field molecule owns the label and the error).
<Field label={t.phone} error={errors.phone}>
  <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} invalid={!!errors.phone} />
</Field>

// Table search.
<Input size="sm" type="search" leadingIcon={<Search />} placeholder={labels.search} aria-label={labels.search} />

// Password with a show button.
<Input size="lg" type={show ? "text" : "password"} dir="ltr" trailingIcon={
  <button type="button" onClick={toggle} aria-label={show ? t.hide : t.show}
    className="-me-2 grid size-(--control-touch-target) place-items-center rounded-md focus-visible:focus-ring">
    {show ? <EyeOff /> : <Eye />}
  </button>} />
```

## Figma

| Property | Kind | Values |
|---|---|---|
| `Size` | Variant | `sm` · `md` · `lg` · `xl` |
| `State` | Variant | `default` · `hover` · `focused` · `error` · `disabled` · `readonly` |
| `Leading icon` | Boolean + Instance swap | an icon |
| `Trailing icon` | Boolean + Instance swap | an icon |
| `Placeholder` / `Value` | Text | text |

- The old set's `Content` (Placeholder / Filled) axis becomes the `Value` text (empty shows the placeholder); `Direction` is dropped: Figma's RTL frame mirrors the slots.
- `md` binds height, padding, gap, icon size and radius to Responsive › `control/*`; `lg` height = `control/height` + `spacing/2`.
- The error text and the label are not part of this component: they belong to `Field`.

## Related

| Component | Pick it when |
|---|---|
| `textarea` | The text can run to several lines |
| `select-menu` | The value comes from a known list |
| `field` (molecule) | Always around an input in a form: label, hint, error |
| `button` | The action next to the input (Apply, Save) |
