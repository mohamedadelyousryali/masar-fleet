"use client";

import { Toaster } from "sonner";

// One toaster per app shell. Top-centre so it's seen on a phone and doesn't
// cover the sidebar; mirrored for Arabic and Urdu.
export function AppToaster({ rtl }: { rtl: boolean }) {
  return <Toaster position="top-center" dir={rtl ? "rtl" : "ltr"} richColors closeButton={false} duration={3500} />;
}
