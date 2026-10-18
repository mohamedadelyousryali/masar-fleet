"use client";

import { PageError } from "@/components/molecules/page-error";

export default function SettingsError(props: { error: Error & { digest?: string }; retry: () => void }) {
  return <PageError {...props} />;
}
