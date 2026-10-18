"use client";

import { PageError } from "@/components/molecules/page-error";

// Any office page that fails to load shows this inside the app shell.
export default function OfficeError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return <PageError {...props} />;
}
