---
name: save-work
description: Commit and push the current changes to the current feature branch, then check the Vercel preview. Use when the user says save, commit, push, "it looks good", "let me see it live", "send it up", or finishes a chunk of work, even if they do not say git. Refuses to commit on main.
---

# save-work

Saving = commit (a named snapshot on this computer) + push (copy it to GitHub). Pushing a feature branch also makes Vercel build a preview URL so the user can look at the real thing before it reaches production.

Explain each step in one or two plain sentences of simple Egyptian Arabic as you go. The user is learning.

## Steps

1. **Guard.** `git branch --show-current`. If it is `main` (or `master`): stop. Do not commit. Run the `git-rescue` skill's "I worked on main" recovery, or start a branch with `start-task`, carrying the changes over.
2. **Look before saving.** `git status --short` and `git diff --stat`. Check that nothing sensitive or junk is included: `.env*` (only `.env.example` is allowed), keys, `*.pem`, `.data/`, `.next/`, build output, big binaries. If something looks wrong, leave it out and say why.
3. **Run the project's checks** when the change touches code: `npm run lint`, and `npm run build` if you changed routes, config, schema or anything that could break the build. Vercel fails the deploy if the build fails, so catching it here is faster. Report failures plainly; do not commit over a broken build without telling the user.
4. **Commit in meaningful chunks**, not one giant commit and not a commit per pixel. A commit should be one idea that could be reverted on its own. Message: short imperative subject, under about 70 characters, saying what changed for the user (`Add Finance approval for large work orders`). Add a body only when the why is not obvious. Stage files by name rather than `git add -A` so surprises stay out.
5. **Push** with `git push -u origin <branch>`. Never push to main from here, never force-push.
6. **Check the preview.** Use the Vercel tools: `list_deployments` for project `masar-fleet` (team `mohamedadelyousryali-3110s-projects`) filtered by this branch. Report state (BUILDING / READY / ERROR) and the preview URL. If ERROR, fetch the build log, explain the cause in plain words and fix it on the same branch.
7. Say what is next: test the preview URL, then `merge-to-main` when happy.

## Know before you push
Vercel Hobby (free) has a daily deployment cap and every push builds a deploy. Group small tweaks into one commit/push instead of pushing every few minutes.
Project env vars on Vercel are set for Production only, so a preview may not reach the real database. If the preview looks empty or errors on data, say that is the likely reason before assuming the code is wrong.
