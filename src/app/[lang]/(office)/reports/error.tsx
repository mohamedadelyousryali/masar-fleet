"use client";

import { PageError } from "@/components/fleet/page-error";

export default function ReportsError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return <PageError {...props} />;
}
