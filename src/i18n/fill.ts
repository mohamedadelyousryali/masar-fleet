// Tiny template helper: fill("Expires in {days} days", { days: 3 }).
// Plurals use ICU style: fill("{n, plural, one {# row} other {# rows}}", { n: 1 }).
// Categories follow Arabic rules (zero, one, two, few, many, other), a superset
// of English, so a missing category falls back to "other".
// Safe for both server and client components.
const pluralRules = new Intl.PluralRules("ar");

export function fill(template: string, values: Record<string, string | number>) {
  return template
    .replace(/\{(\w+), plural,((?:\s*\w+\s*\{[^{}]*\})+)\s*\}/g, (match, k, body: string) => {
      const n = Number(values[k]);
      if (Number.isNaN(n)) return match;
      const forms: Record<string, string> = {};
      for (const [, cat, text] of body.matchAll(/(\w+)\s*\{([^{}]*)\}/g)) forms[cat] = text;
      const form = forms[pluralRules.select(n)] ?? forms.other ?? "";
      return form.replace(/#/g, String(n));
    })
    .replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? `{${k}}`));
}
