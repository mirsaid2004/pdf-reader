// Public, client-safe API of this module. Server-only code is exported from ./server.
export { type Bookmark } from "./bookmark-types";
export { BookmarksPanel } from "./components/bookmarks-panel";
export { HighlightPopover } from "./components/highlight-popover";
export { HighlightsPanel } from "./components/highlights-panel";
export { HighlightsLoading } from "./components/highlights-skeleton";
export { SelectionBar } from "./components/selection-bar";
export {
  highlightColorSchema,
  highlightPartSchema,
  MAX_HIGHLIGHT_TEXT,
  MAX_NOTE_LENGTH,
  MAX_RECTS_PER_HIGHLIGHT,
  noteSchema,
} from "./highlight-schemas";
export {
  type Highlight,
  type HighlightColor,
  type NormalizedRect,
} from "./highlight-types";
export {
  useBookmarks,
  type BookmarkActions,
  type BookmarksState,
} from "./hooks/use-bookmarks";
export {
  useHighlights,
  type HighlightActions,
  type HighlightsState,
} from "./hooks/use-highlights";
export { useTextSelection } from "./hooks/use-text-selection";
export { HIGHLIGHT_STYLES } from "./lib/highlight-styles";
export {
  captureSelection,
  pageAtPoint,
  type CapturedSelection,
  type ViewportBox,
} from "./lib/selection";
