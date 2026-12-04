import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Page, Section, tokensTitle } from "@/stories/kit/docs";
import { GroupTable, type Sample } from "../color-table";
import { tokens, type SemanticToken } from "../tokens";

// Tier 3 · component tokens. One story per file in styles/tokens/components/<level>/
// and per doc in docs/design-system/03-components/<level>/. The components
// themselves live under Components (src/stories/components/).

type Name = "map-marker" | "plate";

// The atomic level of the component the tokens serve (03-components/README.md).
const LEVEL: Record<Name, "atoms" | "molecules" | "organisms"> = { "map-marker": "atoms", plate: "atoms" };

const ABOUT: Record<Name, { ar: string; en: string }> = {
  "map-marker": {
    ar: "علامات العربيات على الخريطة. الخريطة فاتحة في الوضعين، فالقيم مش بتتغير في Dark عن قصد.",
    en: "Fleet markers on the map. The basemap is light in both themes, so the values don't change in Dark on purpose.",
  },
  plate: {
    ar: "لوحة أرقام العربية. بتتبع الـ theme، فعمود اللوحات بيتقري كبيانات في Dark كمان.",
    en: "The vehicle number plate. It follows the theme, so a column of plates reads as data in Dark too.",
  },
};

/** Preview each token the way it's drawn: text as text, rings and lines as borders, glyphs as icons. */
const sample = (t: SemanticToken): Sample =>
  /-text$/.test(t.name) ? "text" : /-(border|divider|ring|ring-selected)$/.test(t.name) ? "border" : /-glyph$/.test(t.name) ? "icon" : "bg";

function ComponentPage({ name }: { name: Name }) {
  const g = tokens.color.components.find((x) => x.title === name);
  const list = (g?.tokens ?? []) as SemanticToken[];
  return (
    <Page
      kicker={{ ar: "الأسس · المستوى ٣ · Component tokens", en: "Foundations · Tier 3 · Component tokens" }}
      title={{ ar: name, en: name }}
      description={ABOUT[name]}
      collection={{ name: "Components", modes: ["Light", "Dark"] }}
      sources={[`src/styles/tokens/components/${LEVEL[name]}/${name}.css`, `docs/design-system/03-components/${LEVEL[name]}/${name}.md`]}
    >
      <Section n="01" title={tokensTitle(list.length)}>
        <GroupTable sample={sample} list={list} />
      </Section>
    </Page>
  );
}

const meta = {
  title: "Foundations/Component tokens",
  tags: ["!autodocs"],
} satisfies Meta;
export default meta;

// Story names = the files in components/<level>/ and 03-components/<level>/.
export const MapMarker: StoryObj = { name: "map-marker", render: () => <ComponentPage name="map-marker" /> };
export const Plate: StoryObj = { name: "plate", render: () => <ComponentPage name="plate" /> };
