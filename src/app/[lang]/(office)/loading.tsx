import { ListSkeleton } from "@/components/organisms/page-skeleton";
import { getDictionary } from "@/i18n/dictionary";

export default async function Loading() {
  const t = await getDictionary();
  return <ListSkeleton label={t.app.loading} />;
}
