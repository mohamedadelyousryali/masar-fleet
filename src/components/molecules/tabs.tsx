import { cn } from "@/lib/utils";

// The one tab bar (docs/design-system/03-components/molecules/tabs.md).
// Sections of the same page under one line: Active · Preventive · History,
// a vehicle's Overview · Fuel · Maintenance. The selected tab sits on a brand
// underline that overlaps the bar's bottom border.
// Classes rather than a component, so a tab is a <Link> when the section
// lives in the URL (aria-current="page"), or a <button role="tab"> with
// aria-selected when it only switches a panel on the page. The bar is any
// flex row with a bottom border (border-b) around the tabs.

/** One tab. active = the section shown now. A count goes after the label as a Badge with ms-1.5. */
export function tabClass(active: boolean) {
  return cn(
    "-mb-px border-b-medium px-3 py-2 text-body whitespace-nowrap transition-colors outline-none focus-visible:focus-ring-inset",
    active ? "border-brand font-medium text-default" : "border-transparent text-tertiary hover:text-default",
  );
}
