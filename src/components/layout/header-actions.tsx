"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

// The top bar holds the page's title and its page-level actions (New report,
// Download, Invite user…). The layout renders empty slots; a page portals
// into them. Section-scoped controls (filters, table actions) stay in the
// page body.
export const HEADER_TITLE_ID = "header-title";
export const HEADER_ACTIONS_ID = "header-actions";

const noop = () => () => {};

function HeaderSlot({ id, children }: { id: string; children: ReactNode }) {
  const slot = useSyncExternalStore(
    noop,
    () => document.getElementById(id),
    () => null,
  );
  return slot ? createPortal(children, slot) : null;
}

export function HeaderTitle({ children }: { children: ReactNode }) {
  return <HeaderSlot id={HEADER_TITLE_ID}>{children}</HeaderSlot>;
}

export function HeaderActions({ children }: { children: ReactNode }) {
  return <HeaderSlot id={HEADER_ACTIONS_ID}>{children}</HeaderSlot>;
}
