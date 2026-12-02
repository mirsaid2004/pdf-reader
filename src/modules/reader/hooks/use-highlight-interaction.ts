"use client";

import { useState } from "react";

import type { HighlightColor } from "@/lib/highlight-colors";
import {
  pageAtPoint,
  useTextSelection,
  type HighlightsState,
  type ViewportBox,
} from "@/modules/annotations";

type Popover = { id: string; anchor: ViewportBox; focusNote: boolean };

/**
 * Text selection → new highlight, and the popover for an existing one.
 * Highlights are drawn below the text layer (no pointer events), so clicks are
 * hit-tested against the saved rects.
 */
export function useHighlightInteraction(
  scroller: HTMLElement | null,
  highlights: HighlightsState,
) {
  const { selection, clear: clearSelection } = useTextSelection(scroller);
  const [popover, setPopover] = useState<Popover | null>(null);
  const popoverHighlight = popover
    ? (highlights.items.find((item) => item.id === popover.id) ?? null)
    : null;

  /** The saved highlight under a screen point, with its on-screen box. */
  const findHighlightAt = (clientX: number, clientY: number) => {
    const hit = pageAtPoint(clientX, clientY);
    if (!hit) return null;
    const box = hit.element.getBoundingClientRect();
    // Newest on top.
    for (const highlight of highlights.forPage(hit.page).toReversed()) {
      for (const rect of highlight.rects) {
        if (
          hit.x < rect.x ||
          hit.x > rect.x + rect.w ||
          hit.y < rect.y ||
          hit.y > rect.y + rect.h
        )
          continue;
        const anchor: ViewportBox = {
          left: box.left + rect.x * box.width,
          top: box.top + rect.y * box.height,
          right: box.left + (rect.x + rect.w) * box.width,
          bottom: box.top + (rect.y + rect.h) * box.height,
        };
        return { highlight, anchor };
      }
    }
    return null;
  };

  /** Opens the popover for the highlight under a click, if there is one. */
  const openAt = (clientX: number, clientY: number) => {
    if (!(window.getSelection()?.isCollapsed ?? true)) return; // a drag-select just ended
    const found = findHighlightAt(clientX, clientY);
    if (found)
      setPopover({
        id: found.highlight.id,
        anchor: found.anchor,
        focusNote: false,
      });
  };

  const highlightSelection = async (
    color: HighlightColor,
    withNote: boolean,
  ) => {
    if (!selection) return;
    const { parts, anchor } = selection;
    clearSelection();
    const created = await highlights.create(parts, color);
    const first = created?.[0];
    if (withNote && first)
      setPopover({ id: first.id, anchor, focusNote: true });
  };

  return {
    selection,
    popover,
    popoverHighlight,
    closePopover: () => setPopover(null),
    findHighlightAt,
    openAt,
    highlightSelection,
  };
}
