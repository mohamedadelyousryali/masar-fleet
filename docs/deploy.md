# Deploying: database migrations

The app never changes the hosted (Supabase) schema while it runs: no migrations
and no drops on boot. Hosted migrations are a separate deploy step,
`npm run db:migrate:hosted` (`src/db/hosted-migrate.ts`).

What it does:

- Applies the Drizzle migrations in `src/db/migrations` that aren't recorded in
  `drizzle.__drizzle_migrations` yet, in one transaction, under advisory lock
  424243 so two builds can't migrate at once. Forward-only, nothing is dropped.
- On a brand-new database it runs every migration. The app's `ensureSeeded()`
  then fills in the demo company on the first request (insert-only, and only
  when `branches` is empty).
- If our tables exist but `drizzle.__drizzle_migrations` doesn't (restored
  backup, table removed by hand), it stops with an error and changes nothing.
- With no `DATABASE_URL` / `POSTGRES_URL` (local dev, Vercel previews) it
  prints a line and exits 0.

## Enable it on Vercel

Vercel → project → Settings → Build and Deployment → Build Command (override):

```sh
npm run db:migrate:hosted && npm run build
```

Production env vars are available during the build, so the step reaches
Supabase there; preview builds have no database URL and skip it. A failed
migration fails the build, so the old deployment keeps serving. Do this
**before** merging a change that adds a migration, or the new code goes live
against the old schema.

Migrations run before the new code is live, while the previous deployment
still serves traffic. Keep each migration backward compatible (add first,
drop in a later deploy).

## Run it by hand

```sh
npx tsx --env-file=.env.local src/db/hosted-migrate.ts
```

`.env.local` must hold the Supabase `DATABASE_URL`. The transaction-pooler URL
(port 6543) is switched to the session pooler (5432), as the app does.

## Local development

Unchanged. PGlite in `./.data/pglite`; `npm run db:reset` deletes it, runs every
migration and seeds the demo company. Vercel previews migrate their throwaway
PGlite in `/tmp` on connect.

`npm run db:reset` with `DATABASE_URL` set wipes and rebuilds the hosted
database. It refuses unless `MASAR_ALLOW_RESET=1` is also set.
