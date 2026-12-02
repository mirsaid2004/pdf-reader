"use client";

import { useCallback, useState } from "react";

import { useStoredState } from "@/lib/use-stored-state";

import type { SidebarTab } from "../components/reader-sidebar";
import { useMediaQuery } from "./use-media-query";

const isSidebarTab = (value: string): value is SidebarTab =>
  value === "contents" ||
  value === "search" ||
  value === "bookmarks" ||
  value === "highlights";

/**
 * Which sidebar tab is open. Wide screens dock it beside the page (remembered
 * per device); narrow ones show an overlay drawer that starts closed and closes
 * after a jump, since it covers the page.
 */
export function useReaderSidebar(goToPage: (page: number) => void) {
  const docked = useMediaQuery("(min-width: 1024px)");
  const [storedSidebar, setStoredSidebar] = useStoredState(
    "reader:sidebar",
    "closed",
  );
  const [overlayTab, setOverlayTab] = useState<SidebarTab | null>(null);
  const [searchFocusSignal, setSearchFocusSignal] = useState(0);
  const storedTab = isSidebarTab(storedSidebar) ? storedSidebar : null;
  const tab = docked ? storedTab : overlayTab;

  const open = useCallback(
    (next: SidebarTab) => {
      if (docked) setStoredSidebar(next);
      else setOverlayTab(next);
      if (next === "search") setSearchFocusSignal((signal) => signal + 1);
    },
    [docked, setStoredSidebar],
  );
  const close = useCallback(() => {
    if (docked) setStoredSidebar("closed");
    else setOverlayTab(null);
  }, [docked, setStoredSidebar]);
  const toggle = (next: SidebarTab) => (tab === next ? close() : open(next));

  const goToPageFromSidebar = useCallback(
    (page: number) => {
      goToPage(page);
      if (!docked) setOverlayTab(null);
    },
    [goToPage, docked],
  );

  return {
    docked,
    tab,
    open,
    close,
    toggle,
    goToPageFromSidebar,
    searchFocusSignal,
  };
}
