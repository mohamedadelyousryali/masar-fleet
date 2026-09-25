// Tiny template helper: fill("Expires in {days} days", { days: 3 }).
// Safe for both server and client components.
export function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? `{${k}}`));
}
