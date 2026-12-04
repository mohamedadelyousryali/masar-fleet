"use client";

import { useEffect, useRef } from "react";
import { useSidebar } from "@/components/organisms/sidebar";
import { below } from "@/lib/breakpoints";

// On a tablet (768–1023 px) the open sidebar left too little room for tables,
// so it folds to its icon rail there and opens again on wider screens. It only
// reacts to the screen size changing, so a manual toggle still sticks.
// Phones already get the slide-over sheet.
export function SidebarAutoCollapse() {
  const { setOpen } = useSidebar();
  const setOpenRef = useRef(setOpen);
  useEffect(() => {
    setOpenRef.current = setOpen;
  }, [setOpen]);
  useEffect(() => {
    const mq = window.matchMedia(below("laptop"));
    const apply = () => setOpenRef.current(!mq.matches);
    if (mq.matches) apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return null;
}
