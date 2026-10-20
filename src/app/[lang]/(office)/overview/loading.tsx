import { PageSkeleton } from "@/components/organisms/page-skeleton";
import { getDictionary } from "@/i18n/dictionary";

export default async function Loading() {
  const t = await getDictionary();
  return <PageSkeleton label={t.app.loading} kpis={4} panels={3} />;
}
