"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

// Page-level actions (New report, Download, Invite user…) shown in the top
// bar next to the page title. The layout renders an empty slot; a page
// portals its buttons into it. Section-scoped controls (filters, table
// actions) stay in the page body.
export const HEADER_ACTIONS_ID = "header-actions";

const noop = () => () => {};

export function HeaderActions({ children }: { children: ReactNode }) {
  const slot = useSyncExternalStore(
    noop,
    () => document.getElementById(HEADER_ACTIONS_ID),
    () => null,
  );
  return slot ? createPortal(children, slot) : null;
}
