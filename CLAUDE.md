@AGENTS.md

# How we work in this repo

The owner is a product designer building this with AI and learning git as they go. Explain what you do in a sentence or two of simple Egyptian Arabic, and teach the concept behind it. Never assume they can read a diff.

- `main` is production: every push to it is live on Vercel within a minute. Never commit or push to `main` directly. Every change gets its own branch (`feat/`, `fix/`, `ui/`, `chore/`, `db/` + short-kebab-name) and ships through the skills in `.claude/skills/`:
  `start-task` -> `save-work` -> `merge-to-main`, with `explain-my-diff` before merging, `safety-guardrails` for database/secrets/money, and `git-rescue` when something went wrong.
- A hook (`.claude/hooks/block-main-push.sh`) blocks pushes to main and force pushes. It is a safety net, not a reason to stop following the skills.
- Free tiers only: do not use or suggest anything that costs money (see `safety-guardrails`).
- Migrations in `src/db/migrations` apply to the production database on app start. Ask before adding one.
- Group small visual tweaks into one commit and one push; each push builds a Vercel deployment and the Hobby plan has a daily cap.
