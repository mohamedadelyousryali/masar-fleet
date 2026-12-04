import { DetailSkeleton } from "@/components/organisms/page-skeleton";
import { getDictionary } from "@/i18n/dictionary";

export default async function Loading() {
  const t = await getDictionary();
  return <DetailSkeleton label={t.app.loading} />;
}
