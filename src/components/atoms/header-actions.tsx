"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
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
  // The new page's title is here: drop the stand-in.
  useEffect(() => setPendingTitle(null), []);
  return <HeaderSlot id={HEADER_TITLE_ID}>{children}</HeaderSlot>;
}

// Going back up a breadcrumb, the page unmounts while the parent loads and
// the title slot would sit empty. The crumb sets its label here first and
// the bar shows it until the parent's own title arrives.
let pending: string | null = null;
const listeners = new Set<() => void>();
export function setPendingTitle(label: string | null) {
  pending = label;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));

// Sits right after the title slot (a `peer`) and shows only while it's empty.
export function PendingTitle() {
  const label = useSyncExternalStore(subscribe, () => pending, () => null);
  return label ? <span className="hidden truncate text-body font-semibold peer-empty:inline">{label}</span> : null;
}

export function HeaderActions({ children }: { children: ReactNode }) {
  return <HeaderSlot id={HEADER_ACTIONS_ID}>{children}</HeaderSlot>;
}
