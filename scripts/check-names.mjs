// Fails when a name differs between the token CSS, the docs and Storybook.
// The three trees are the same (docs/design-system/README.md › One structure):
//   tier folder → one file per collection or group → one story per group.
// Run: npm run check:names
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const CSS = "src/styles/tokens/";
const DOCS = "docs/design-system/";
const STORIES = "src/stories/foundations/";
const TIERS = [
  { css: "primitives", docs: "01-primitives", stories: "primitives" },
  { css: "semantic", docs: "02-semantic", stories: "semantic" },
  { css: "components", docs: "03-components", stories: "components" },
];
// Stories that check tokens instead of listing a group.
const CHECKS = new Set(["contrast"]);

const problems = [];
const list = (dir, ext) => (existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).sort() : []);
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
// CSS property (the group) → Tailwind's word in the token (00-rules/naming.md).
const TOKEN_WORD = {
  "font-family": ["font"],
  "font-size": ["text"],
  "line-height": ["leading", "line-height"],
  "letter-spacing": ["tracking"],
  "text-styles": ["text"],
};
const docTitle = (file) => readFileSync(join(ROOT, file), "utf8").match(/^# (.+)$/m)?.[1].trim();

for (const t of TIERS) {
  const css = list(CSS + t.css, ".css");
  const docs = list(DOCS + t.docs, ".md");
  same("files", css, docs, `${DOCS}${t.docs}/ vs ${CSS}${t.css}/`);

  // Each doc's title is its file name, as written in Figma (collections capitalized).
  for (const d of docs) {
    const title = docTitle(`${DOCS}${t.docs}/${d}.md`);
    if (title?.toLowerCase() !== d) problems.push(`title: ${DOCS}${t.docs}/${d}.md is "# ${title}", expected "# ${d}"`);
    // A group is named after its token word (00-rules/naming.md): every token
    // under "### spacing" carries "spacing". Typography groups use the CSS
    // property, and its tokens carry Tailwind's word for it (TOKEN_WORD).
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
    same("stories", docs, names, `${STORIES}${t.stories}/`);
  }
}

if (problems.length) {
  console.error(`check:names: ${problems.length} name(s) differ between the CSS, the docs and Storybook\n`);
  for (const p of problems) console.error("  " + p);
  process.exit(1);
}
console.log("check:names: CSS, docs and Storybook use the same names");
