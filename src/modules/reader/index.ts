// Public, client-safe API of this module. Server-only code is exported from ./server.
export { PdfReader } from "./components/pdf-reader";
export { ReaderSkeleton } from "./components/reader-skeleton";
export { SearchPanel } from "./components/search-panel";
export { TocPanel } from "./components/toc-panel";
export {
  useBookSearch,
  type BookSearch,
  type SearchHighlight,
} from "./hooks/use-book-search";
export { useReadingTracker } from "./hooks/use-reading-tracker";
export { percentForPage } from "./lib/percent";
export { computeSearchRects } from "./lib/search/page-highlights";
