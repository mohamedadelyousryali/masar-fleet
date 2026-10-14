# Masar Fleet (مسار)

Fleet operations for Saudi trucking companies: live map, shipments, incidents, maintenance, fuel, compliance and reports. Arabic-first (RTL), with English. Office web app + a driver mobile app (ar, en, ur, hi, bn).

## Run it on your machine

You need Node 20+ and git.

```bash
git clone https://github.com/mohamedadelyousryali/masar-fleet.git
cd masar-fleet
npm install
cp .env.example .env.local   # leave DATABASE_URL empty → local database in .data/
npm run db:reset             # create tables + demo data
npm run dev                  # http://localhost:3000
```

Open in VS Code: `code .`

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the app locally |
| `npm run build` | Production build |
| `npm run lint` / `npm test` | Check code / run tests |
| `npm run db:reset` | Wipe the local database and reseed demo data |
| `npm run db:generate` | New migration after editing `src/db/schema.ts` |
| `npm run storybook` | Design system pages (port 6006) |
| `npm run tokens:docs` | Regenerate the color/density docs from the tokens |

## Folders

```
src/
  app/            Pages and API routes (Next.js). [lang]/(office) = office app, [lang]/driver = driver app
  components/     UI, one folder per module (fuel, maintenance, …)
    ui/           Shared building blocks (buttons, tables, StatCard, …)
    driver-app/   Driver mobile app parts
  domain/         Business rules as pure functions (no database). Tests live here.
  server/         Server actions: everything that changes data
  db/             Database: schema, migrations, seed, queries (read-only)
  integrations/   Outside services: email, push, SMS, WASL
  simulator/      Fake trucks moving on the map (demo)
  i18n/           All text, per language
  lib/            Small helpers (formatting, auth, env)
  styles/tokens/  Design tokens (colors, density, type)
  stories/        Storybook pages
docs/             Read this → docs/README.md
```

**The rule:** a page reads from `db/queries`, changes go through `server/`, and the logic itself sits in `domain/`.

## Database

- Locally: PGlite (Postgres in a file, `.data/pglite`). Nothing to install.
- Online: Supabase, via `DATABASE_URL`. See [docs/deploy.md](docs/deploy.md).

## Docs

Start at [docs/README.md](docs/README.md).
