// Fails when a name differs between the token CSS, the docs and Storybook.
// The three trees are the same (docs/design-system/README.md › One structure):
//   tier folder → one file per collection or group → one story per group.
// Tier 3 adds one folder per atomic level (atoms, molecules, organisms) in
// src/components/, src/stories/components/, docs/design-system/03-components/
// and src/styles/tokens/components/ (docs/design-system/03-components/README.md).
// Run: npm run check:names
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const CSS = "src/styles/tokens/";
const DOCS = "docs/design-system/";
const STORIES = "src/stories/foundations/";
// Component tokens sit one folder deeper, in their component's level (levels: true).
const TIERS = [
  { css: "primitives", docs: "01-primitives", stories: "primitives" },
  { css: "semantic", docs: "02-semantic", stories: "semantic" },
  { css: "components", docs: "03-components", stories: "component-tokens", levels: true },
];
const LEVELS = ["atoms", "molecules", "organisms"];
const cap = (w) => w[0].toUpperCase() + w.slice(1);
// Stories that check tokens instead of listing a group.
const CHECKS = new Set(["contrast"]);

const problems = [];
const list = (dir, ext) => (existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(ext) && f !== "README.md").map((f) => f.slice(0, -ext.length)).sort() : []);
/** list(), one folder per atomic level: "atoms/plate". */
const listLevels = (dir, ext) => LEVELS.flatMap((l) => list(`${dir}/${l}`, ext).map((f) => `${l}/${f}`));
const same = (what, a, b, where) => {
  const missing = a.filter((x) => !b.includes(x));
  const extra = b.filter((x) => !a.includes(x));
  if (missing.length || extra.length) problems.push(`${what}: ${where}${missing.length ? ` is missing ${missing.join(", ")}` : ""}${extra.length ? ` has extra ${extra.join(", ")}` : ""}`);
};

/** { title, names } for every stories file in a folder. */
function stories(dir) {
  return list(dir, ".stories.tsx").map((f) => {
    const src = readFileSync(join(ROOT, dir, f + ".stories.tsx"), "utf8");
    return {
      file: f,
      title: src.match(/^\s*title:\s*"([^"]+)"/m)?.[1] ?? "",
      names: [...src.matchAll(/StoryObj\s*=\s*\{\s*name:\s*"([^"]+)"/g)].map((m) => m[1]),
    };
  });
}
/** A ### heading without its count or bracketed word ("line-height (leading) · 13" → "line-height"). */
const groupName = (h) => h.split(" · ")[0].replace(/\s*\(.*\)$/, "").trim();
/** The ### group headings of a doc, without counts ("bg · 21" → "bg"). */
const groupsIn = (file) =>
  [...readFileSync(join(ROOT, file), "utf8").matchAll(/^### (.+)$/gm)].map((m) => groupName(m[1]));
/** [group, tokens] for every ### group: the first column of its tables. */
const tokensByGroup = (file) =>
  readFileSync(join(ROOT, file), "utf8")
    .split(/^### /m)
    .slice(1)
    .map((sec) => [groupName(sec.split("\n")[0]), [...sec.matchAll(/^\| `(--[\w-]+)`/gm)].map((m) => m[1])]);
const GROUPS_OF_WORDS = new Set(["base"]);
// text-styles is the one group whose tokens carry a shorter word: --text-heading.
const TOKEN_WORD = { "text-styles": ["text"] };
const docTitle = (file) => readFileSync(join(ROOT, file), "utf8").match(/^# (.+)$/m)?.[1].trim();

for (const t of TIERS) {
  const css = t.levels ? listLevels(CSS + t.css, ".css") : list(CSS + t.css, ".css");
  // A level folder also holds the component docs (atoms/spinner.md): those are
  // checked with the levels below, not as token docs.
  const isComponentDoc = (d) => !css.includes(d) && existsSync(join(ROOT, `src/components/${d}.tsx`));
  const docs = t.levels ? listLevels(DOCS + t.docs, ".md").filter((d) => !isComponentDoc(d)) : list(DOCS + t.docs, ".md");
  same("files", css, docs, `${DOCS}${t.docs}/ vs ${CSS}${t.css}/`);

  // Each doc's title is its file name, as written in Figma (collections capitalized).
  for (const d of docs) {
    const title = docTitle(`${DOCS}${t.docs}/${d}.md`);
    const name = d.split("/").pop();
    if (title?.toLowerCase() !== name) problems.push(`title: ${DOCS}${t.docs}/${d}.md is "# ${title}", expected "# ${name}"`);
    // A group is named after its token word (00-rules/naming.md): every token
    // under "### spacing" carries "spacing" (text-styles: TOKEN_WORD).
    // base (white, black) is the one group of words.
    for (const [g, tokens] of tokensByGroup(`${DOCS}${t.docs}/${d}.md`)) {
      if (GROUPS_OF_WORDS.has(g)) continue;
      const words = [g, ...(TOKEN_WORD[g] ?? [])];
      const off = tokens.filter((tk) => !words.some((w) => tk.startsWith(`--${w}`) || tk.includes(`-${w}-`) || tk.endsWith(`-${w}`)));
      if (off.length) problems.push(`group: ${DOCS}${t.docs}/${d}.md › ${g} holds ${off.join(", ")}, which don't carry "${g}"`);
    }
  }

  const pages = stories(STORIES + t.stories);
  if (t.css === "semantic") {
    // One stories file per collection; its stories are the doc's ### groups.
    same("pages", docs, pages.map((p) => p.file.toLowerCase()), `${STORIES}${t.stories}/`);
    for (const p of pages) {
      const doc = `${DOCS}${t.docs}/${p.file.toLowerCase()}.md`;
      if (!existsSync(join(ROOT, doc))) continue;
      const groups = groupsIn(doc);
      const names = p.names.filter((n) => !CHECKS.has(n));
      if (!p.title.endsWith("/" + p.file)) problems.push(`title: ${p.file}.stories.tsx is "${p.title}", expected ".../${p.file}"`);
      same("groups", groups.length ? groups : [p.file], names, `${p.file}.stories.tsx vs ${doc}`);
    }
  } else {
    // One page for the tier; its stories are the files.
    const names = pages.flatMap((p) => p.names);
    same("stories", docs.map((d) => d.split("/").pop()), names, `${STORIES}${t.stories}/`);
  }
}

// ── Tier 3 · the atomic levels ───────────────────────────────────────────
// Every level has the same folder in src, stories and docs. The table in
// 03-components/README.md lists exactly the files in src/components/<level>/.
// A level's stories and docs are named after its components (or its token
// files), and a component never imports from a level above its own.
const COMP = "src/components/";
const COMP_STORIES = "src/stories/components/";
const COMP_DOCS = DOCS + "03-components/";
const RANK = Object.fromEntries(LEVELS.map((l, i) => [l, i]));
const files = Object.fromEntries(LEVELS.map((l) => [l, list(COMP + l, ".tsx")]));

const readme = existsSync(join(ROOT, COMP_DOCS + "README.md")) ? readFileSync(join(ROOT, COMP_DOCS + "README.md"), "utf8") : "";
if (!readme) problems.push(`levels: ${COMP_DOCS}README.md is missing`);
// | `button` | Atom | [`src/components/atoms/button.tsx`](…) | — |
const rows = [...readme.matchAll(/^\| `([\w-]+)` \| (\w+) \| \[?`src\/components\/(atoms|molecules|organisms)\/([\w-]+)\.tsx`/gm)];
for (const [, name, word, level, file] of rows) {
  if (name !== file) problems.push(`levels: README row \`${name}\` points at ${level}/${file}.tsx`);
  if (word.toLowerCase() + "s" !== level) problems.push(`levels: README row \`${name}\` says ${word} but the file is in ${level}/`);
}

for (const l of LEVELS) {
  const Level = cap(l);
  if (!existsSync(join(ROOT, COMP + l))) problems.push(`levels: ${COMP}${l}/ is missing`);
  if (!existsSync(join(ROOT, `${COMP_DOCS}${l}/README.md`))) problems.push(`levels: ${COMP_DOCS}${l}/README.md is missing`);
  same("levels", files[l], rows.filter((r) => r[3] === l).map((r) => r[4]).sort(), `${COMP_DOCS}README.md table vs ${COMP}${l}/`);

  // Stories: <Level>.stories.tsx is the overview; every other file is one component.
  const pages = stories(COMP_STORIES + l);
  const overview = pages.find((p) => p.file === Level);
  if (!overview) problems.push(`levels: ${COMP_STORIES}${l}/${Level}.stories.tsx (the overview) is missing`);
  else if (overview.title !== `Components/${Level}/Overview`) problems.push(`title: ${COMP_STORIES}${l}/${Level}.stories.tsx is "${overview.title}", expected "Components/${Level}/Overview"`);
  for (const p of pages.filter((p) => p.file !== Level)) {
    if (!files[l].includes(p.file)) problems.push(`stories: ${COMP_STORIES}${l}/${p.file}.stories.tsx has no ${COMP}${l}/${p.file}.tsx`);
    if (p.title !== `Components/${Level}/${p.file}`) problems.push(`title: ${COMP_STORIES}${l}/${p.file}.stories.tsx is "${p.title}", expected "Components/${Level}/${p.file}"`);
  }

  // Docs: one per component or per component-token file of the level.
  const tokenFiles = list(`${CSS}components/${l}`, ".css");
  for (const d of list(`${COMP_DOCS}${l}`, ".md")) {
    if (!files[l].includes(d) && !tokenFiles.includes(d)) problems.push(`docs: ${COMP_DOCS}${l}/${d}.md names no file in ${COMP}${l}/ or ${CSS}components/${l}/`);
  }

  // Imports: own level or below.
  for (const f of files[l]) {
    const src = readFileSync(join(ROOT, `${COMP}${l}/${f}.tsx`), "utf8");
    for (const [, to, name] of src.matchAll(/from "@\/components\/(atoms|molecules|organisms)\/([\w-]+)"/g)) {
      if (RANK[to] > RANK[l]) problems.push(`imports: ${COMP}${l}/${f}.tsx imports ${to}/${name}, a level above ${l}`);
    }
  }
}

if (problems.length) {
  console.error(`check:names: ${problems.length} name(s) differ between the CSS, the docs and Storybook\n`);
  for (const p of problems) console.error("  " + p);
  process.exit(1);
}
console.log("check:names: CSS, docs and Storybook use the same names");
