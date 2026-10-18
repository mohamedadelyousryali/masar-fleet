import { PageSkeleton } from "@/components/organisms/page-skeleton";

export default function ReportsLoading() {
  return <PageSkeleton kpis={6} panels={2} />;
}
