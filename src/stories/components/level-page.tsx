import { Callout, Mono, Page, Panel, Section, TABLE_HEAD } from "@/stories/kit/docs";
import { useT } from "@/stories/kit/env";

// The overview page of one atomic level (docs/design-system/03-components/README.md).
// The lists come from the folders themselves, so the page can't drift from
// the code: src/components/<level>/, src/stories/components/<level>/ and
// src/styles/tokens/components/<level>/.

declare global {
  interface ImportMeta {
    /** Vite's import.meta.glob. Only the keys (file paths) are read here; nothing is loaded. */
    glob(pattern: string): Record<string, () => Promise<unknown>>;
  }
}

export type Level = "atoms" | "molecules" | "organisms";

// import.meta.glob needs a literal pattern, so one call per folder.
const COMPONENTS: Record<Level, string[]> = {
  atoms: Object.keys(import.meta.glob("../../components/atoms/*.tsx")),
  molecules: Object.keys(import.meta.glob("../../components/molecules/*.tsx")),
  organisms: Object.keys(import.meta.glob("../../components/organisms/*.tsx")),
};
const STORIES: Record<Level, string[]> = {
  atoms: Object.keys(import.meta.glob("./atoms/*.stories.tsx")),
  molecules: Object.keys(import.meta.glob("./molecules/*.stories.tsx")),
  organisms: Object.keys(import.meta.glob("./organisms/*.stories.tsx")),
};
const TOKENS: Record<Level, string[]> = {
  atoms: Object.keys(import.meta.glob("../../styles/tokens/components/atoms/*.css")),
  molecules: Object.keys(import.meta.glob("../../styles/tokens/components/molecules/*.css")),
  organisms: Object.keys(import.meta.glob("../../styles/tokens/components/organisms/*.css")),
};

const base = (path: string, ext: string) => path.split("/").pop()!.slice(0, -ext.length);

const TITLE: Record<Level, { ar: string; en: string }> = {
  atoms: { ar: "Atoms", en: "Atoms" },
  molecules: { ar: "Molecules", en: "Molecules" },
  organisms: { ar: "Organisms", en: "Organisms" },
};

// Same lines as docs/design-system/03-components/README.md › The levels.
const MEANS: Record<Level, { ar: string; en: string }> = {
  atoms: {
    ar: "عنصر واحد أو control واحد، زي `button` و`input` و`status-badge`. مابيستخدمش أي component تاني من مسار.",
    en: "One element or one control, like `button`, `input` or `status-badge`. It uses no other Masar component.",
  },
  molecules: {
    ar: "كام atom بيعملوا شغلانة واحدة مع بعض: menu، dialog، stat card، أو empty state.",
    en: "A few atoms that do one job together: a menu, a dialog, a stat card, an empty state.",
  },
  organisms: {
    ar: "جزء كامل من الشاشة، ليه layout خاص بيه وغالبًا data أو state: الـ sidebar، الـ data table، الـ page header.",
    en: "A whole section of a screen, with its own layout and often its own data or state: the sidebar, the data table, the page header.",
  },
};

export function LevelPage({ level }: { level: Level }) {
  const t = useT();
  const stories = new Set(STORIES[level].map((p) => base(p, ".stories.tsx")));
  const rows = COMPONENTS[level].map((p) => base(p, ".tsx")).sort();
  const tokens = TOKENS[level].map((p) => base(p, ".css")).sort();
  const withStory = rows.filter((r) => stories.has(r)).length;
  return (
    <Page
      kicker={{ ar: "Components · المستوى ٣", en: "Components · Tier 3" }}
      title={TITLE[level]}
      description={MEANS[level]}
      sources={[`src/components/${level}/`, `docs/design-system/03-components/${level}/`]}
    >
      <Section
        n="01"
        title={{ ar: `${rows.length} components`, en: `${rows.length} components` }}
        description={{ ar: `${withStory} منهم ليهم story.`, en: `${withStory} of them have a story.` }}
      >
        <Panel>
          <div className="overflow-x-auto">
            <table className="w-full text-body">
              <thead className={TABLE_HEAD}>
                <tr>
                  <th className="px-3 py-2 text-start">Component</th>
                  <th className="px-3 py-2 text-start">{t({ ar: "الملف", en: "File" })}</th>
                  <th className="px-3 py-2 text-start">Story</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r} className="border-t border-subtle">
                    <td className="px-3 py-2 whitespace-nowrap">
                      <Mono>{r}</Mono>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-secondary">
                      <Mono>{`src/components/${level}/${r}.tsx`}</Mono>
                    </td>
                    <td className="px-3 py-2 text-secondary">{stories.has(r) ? <Mono>{`${r}.stories.tsx`}</Mono> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </Section>

      {tokens.length > 0 && (
        <Section n="02" title={{ ar: "Component tokens", en: "Component tokens" }}>
          <Callout title={tokens.map((x) => `\`${x}\``).join(" · ")}>
            {t({
              ar: `الـ tokens بتاعة المستوى ده في \`src/styles/tokens/components/${level}/\`، وصفحتها Foundations › Component tokens.`,
              en: `This level's tokens live in \`src/styles/tokens/components/${level}/\`, and their page is Foundations › Component tokens.`,
            })}
          </Callout>
        </Section>
      )}

      <Section n={tokens.length > 0 ? "03" : "02"} title={{ ar: "تختار المستوى إزاي", en: "Picking a level" }}>
        <Callout title={t({ ar: "القاعدة", en: "The rule" })}>
          {t({
            ar: "اختار المستوى حسب الشغلانة اللي بيعملها الـ component. بيستخدم components من مستواه أو اللي تحته، عمره ما يستورد من مستوى أعلى (`npm run check:names` بيتأكد). التفاصيل في `docs/design-system/03-components/README.md`.",
            en: "Pick the level by the job the component does. It uses components from its own level or below, never from a level above (`npm run check:names` checks this). Details: `docs/design-system/03-components/README.md`.",
          })}
        </Callout>
      </Section>
    </Page>
  );
}
