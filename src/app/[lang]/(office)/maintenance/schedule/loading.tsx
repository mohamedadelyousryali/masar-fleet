import { PageSkeleton } from "@/components/fleet/page-skeleton";

export default function Loading() {
  return <PageSkeleton kpis={0} panels={2} />;
}
