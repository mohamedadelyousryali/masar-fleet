# Plan: AI access to Masar (MCP)

**Status:** parked. Think it through before writing code. Start only after the design and logic of every module are done.

## Goal

A user can work with Masar from the AI tool they already use (Claude, ChatGPT, Cursor, …), with **the same permissions** they have in the app. For example:

- "Which trucks are late in maintenance?"
- "Summarize this week's fuel anomalies."
- "Approve the quote on WO-2001."

Masar is not replaced. The AI is a **second door** into the same rules.

## The picture

```
Today:     Browser ──> Next.js pages ──> server actions ──> server/* + domain/* ──> DB
                                         (requireAccess)

Added:     Claude ───> /api/mcp ──> MCP tools ───────────┘   (same logic, same DB)
                       (token → user → same role checks)
```

What stays the same:

- the DB;
- `domain/*`: the pure rules;
- `server/*`: operations, incidents, and the rest;
- the permissions table;
- History.

What is new:

1. **One endpoint, `/api/mcp`, in the same Next.js app.** It holds the list of tools; each tool is a name, a description, an input schema and a function.
2. **Auth by token, not only by cookie.**
   - `requireAccess()` reads the browser session today.
   - The MCP needs OAuth: the user signs in to Masar once from Claude, Claude keeps a token, and every call maps to that user and role.
   - The guard has to accept both.
3. **Logic callable without a form.**
   - Some rules may live inside server actions.
   - They move to `server/*` so the action and the tool call the same function.
4. **History marks the source**, for example "Ali (via AI)".
5. **Limits:**
   - rate limits;
   - read tools first;
   - write tools always ask the user to confirm before they run.

## An Ops Manager's day with it

1. **One time:** Claude → Connectors → add the Masar URL → sign in with their Masar account.
2. They ask: "What needs my attention today?"
3. Claude calls `get_attention_items`. Masar checks the token: Ops Manager, allowed. It returns only this user's data, and Claude summarizes it.
4. They say: "Send WO-2003 to the Riyadh workshop."
5. Claude shows the action and asks for a yes. Masar runs the same `assign` logic the button runs and writes it to History.
6. If they ask for something their role can't do, Masar refuses, the same as in the app.

## Phases

1. **Read-only on local:**
   - 3–4 tools (attention items, late work orders, vehicle status, fuel anomalies);
   - a dev token;
   - tested from Claude Code.
2. **Real auth:** OAuth sign-in and role mapping, deployed on a Preview.
3. **Write tools with confirmation:** a few high-value actions only, each logged in History.
4. **(Later, maybe) an in-app assistant** using the same tools, for users who don't use an AI tool.

## Questions to think through before building

- **Data privacy:** company data goes to the AI provider. Is that acceptable to customers, which tools are allowed, and is there an admin on/off switch?
- **Which tools first:** design them by user intent, not one per table. Few tools, clear descriptions.
- **Which roles get access:** Drivers? Probably not at first.
- **Write actions:** which ones are allowed at all, and does any need a second person to approve?
- **Language:** answers in Arabic and English. Tool data stays neutral; the AI writes the text.
- **Logging and cost:** what we record per call, and whether we limit usage per company.
- **Testing:** a fixed list of questions per tool, checked after each change.
