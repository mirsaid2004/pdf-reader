// Public, client-safe API of this module. Server-only code is exported from ./server.
export { type Bookmark } from "./bookmark-types";
export { BookmarksPanel } from "./components/bookmarks-panel";
export { HighlightPopover } from "./components/highlight-popover";
export { HighlightsPanel } from "./components/highlights-panel";
export { HighlightsLoading } from "./components/highlights-skeleton";
export { SelectionBar } from "./components/selection-bar";
export { type Highlight } from "./highlight-types";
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
export { pageAtPoint, type ViewportBox } from "./lib/selection";
