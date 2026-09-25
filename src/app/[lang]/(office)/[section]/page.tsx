import { notFound } from "next/navigation";
import { Hammer } from "lucide-react";
import { PageHeader } from "@/components/fleet/page-header";
import { fill, getDictionary, getLocale } from "@/i18n/dictionary";
import { formatNumber } from "@/lib/format";

// Sections from the sitemap (D3) that aren't built yet, and the build phase
// each one lands in (Features.md → Build phases). Built sections have their
// own folders, which Next.js matches before this dynamic route.
const PLANNED = {
  map: 2,
  incidents: 3,
  maintenance: 3,
  fuel: 3,
  dispatch: 4,
  trips: 4,
  messages: 4,
  compliance: 5,
  reports: 6,
  settings: 6,
} as const;

export default async function PlannedSection({ params }: PageProps<"/[lang]/[section]">) {
  const { section } = await params;
  if (!(section in PLANNED)) notFound();
  const key = section as keyof typeof PLANNED;
  const [t, locale] = await Promise.all([getDictionary(), getLocale()]);

  return (
    <>
      <PageHeader title={t.nav[key]} />
      <div className="grid place-items-center rounded-xl border border-dashed py-20 text-center">
        <Hammer className="size-6 text-muted-foreground" />
        <p className="mt-3 font-medium">
          {fill(t.comingSoon.title, { phase: formatNumber(PLANNED[key], locale) })}
        </p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t.comingSoon.body}</p>
      </div>
    </>
  );
}
