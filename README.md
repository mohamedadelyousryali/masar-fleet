# Masar · مسار

**Fleet operations for Saudi businesses.** Masar turns the alerts a fleet produces every day (fuel anomalies, engine fault codes, late shipments, expiring documents) into one incident with an owner, a deadline and a next step, and gets the instruction to the driver in their own language.

**[Live demo →](https://masar-fleet-ten.vercel.app)** · **[Design system (Storybook) →](https://masar-fleet-ten.vercel.app/storybook)**

The demo needs no sign-up. Enter as an operations manager, a dispatcher, a maintenance supervisor or a driver.

> A portfolio case study, designed and built end to end by **Mohamed Adel**: research, UX, design system and code. The company, vehicles and drivers in the demo are simulated.

![The incidents screen](docs/screenshots/incidents.webp)

## The problem

A mid-size fleet in Riyadh, Jeddah or Dammam runs on scattered signals: a tracker alert, a call from the workshop, a shipment sheet in Excel, a WhatsApp message nobody read. Everyone sees a piece and nobody owns the whole picture. Fuel is 25–35% of operating cost, WASL live tracking becomes mandatory for commercial vehicles in 2026, and one fleet's drivers often read five different languages.

## What it does

| | |
|---|---|
| **Incidents** | Related alerts group into one incident with a priority, an owner and a deadline. Late incidents escalate on their own; the next step is suggested. |
| **Fuel** | Every fill-up is checked against distance, tank size and location, with the reason in words. Fuel-card statements import in a minute. |
| **Maintenance** | A work-order board from report to repair, preventive service by kilometre or by date, costs and approvals in one place. |
| **Shipments & dispatch** | When a vehicle goes to the workshop, its shipments are re-assigned with the best candidate suggested. |
| **Compliance** | Registrations, insurance, operating cards, licences and iqamas tracked; a vehicle that isn't allowed on the road can't be dispatched. |
| **Driver app** | A phone-first app in Arabic, English, Urdu, Hindi and Bengali: icons, audio, and pre-translated templates instead of machine translation. |
| **Reports** | Cost per km, utilization, time to resolve, and a report builder for your own views. |

Arabic-first and right-to-left from the start, with English alongside; Riyadh time and riyals throughout.

| Fuel | Maintenance | Reports |
|---|---|---|
| ![Fuel](docs/screenshots/fuel.webp) | ![Maintenance](docs/screenshots/maintenance.webp) | ![Reports](docs/screenshots/reports.webp) |

## Design system

Every screen is built from one design system, documented in [Storybook](https://masar-fleet-ten.vercel.app/storybook) and in [`docs/design-system`](docs/design-system/README.md).

- **Tokens in three layers:** primitives → semantic → component, as CSS custom properties, with a generated `tokens.json` usage index.
- **Atomic components:** atoms, molecules and organisms, each with its story and its doc (when to use it, when not, properties, states, accessibility).
- **Checked in CI:** `check:names` keeps CSS, docs and Storybook on the same names; `check:scales` rejects any value that isn't on a primitive scale.
- **No one-off UI:** every button, tile, row and link maps to a component.

```sh
npm run storybook
```

## Stack

- **Next.js 16** (App Router, server actions) and **React 19**
- **Tailwind CSS v4** and **Base UI** for accessible primitives
- **Drizzle ORM** on **Postgres** (Supabase) in production, **PGlite** locally and in previews
- **MapLibre GL** for the live map; **GSAP** on the landing page
- **Storybook 10** and **Vitest**; GitHub Actions runs types, lint, design-system checks and tests on every push

## Run it locally

```sh
npm install
npm run dev
```

Open http://localhost:3000. With no `DATABASE_URL` the app runs on a local PGlite database and seeds the demo company on the first request. See [`.env.example`](.env.example) for the optional settings and [`docs/deploy.md`](docs/deploy.md) for hosted migrations.

```sh
npm test               # unit tests
npm run lint           # eslint
npm run check:names    # design-system naming
npm run check:scales   # design-system scales
```

## Repository

```
src/
  app/            routes: landing, office app, driver app, demo
  components/     atoms · molecules · organisms, plus feature components
  domain/         business rules: incidents, fuel, dispatch, compliance…
  db/             schema, migrations, seed
  styles/tokens/  primitives · semantic · component tokens
  stories/        Storybook
docs/
  design-system/  tokens, components, rules, guides
  ux/             UX specs per flow
```

---

Designed and built by **Mohamed Adel**.
