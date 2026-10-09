---
name: explain-my-diff
description: Explain in plain, non-technical language what changed in the code and what could go wrong. Use whenever the user asks what changed, what you did, whether it is safe, to review before merging, "explain this to me", "what is in this commit/branch", or before any merge to main, even if they do not say diff or review.
---

# explain-my-diff

The user is a product designer who builds with AI and cannot yet judge code by reading it. The point of this skill is to give them the understanding to decide whether to ship, so write for that person: no unexplained jargon, no walls of code.

Answer in simple Egyptian Arabic (keep file names, function names and UI labels in English).

## Steps

1. Pick the range: uncommitted work `git diff` + `git diff --staged`; a branch `git diff origin/main...HEAD`; a commit `git show <sha>`. Also read `git log --oneline` for the range.
2. Read the actual changes. Do not summarise from commit messages alone.
3. Report in this shape:
   - **In one sentence:** what the user will see differently in the product.
   - **What changed:** 3-6 bullets grouped by screen/feature, not by file. Name the screens the way the user does (Fuel, Maintenance board).
   - **What it touches under the hood:** only if relevant: database tables or migrations, auth/sessions, environment variables, shared components (a change to Button or PlateNumber affects every page that uses it), dependencies in package.json.
   - **Risk, honestly rated low / medium / high** with the reason. High: migrations, auth, anything that runs on app start, deleting data, new env vars, shared components. Say how to check each risk in the preview.
   - **What I did not verify:** tests that were not run, pages not opened. Never imply you checked something you did not.
4. End with a clear recommendation: safe to merge, or fix first and what.

## Why
The user learns to read changes by seeing them explained against real work. Mentioning shared components and migrations every time teaches them which changes are cheap and which are expensive.
