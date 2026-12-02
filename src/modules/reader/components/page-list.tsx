"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";

import type { Highlight } from "@/modules/annotations";

import type { SearchHighlight } from "../hooks/use-book-search";
import type {
  PagesLayout,
  PagesView,
  PageSize,
} from "../hooks/use-virtual-pages";
import { PageView } from "./page-view";

type PageListProps = {
  doc: PDFDocumentProxy;
  layout: PagesLayout;
  view: PagesView;
  cssScale: number;
  canvasFilter: string;
  onSize: (pageNumber: number, size: PageSize) => void;
  onRenderError: () => void;
  search: SearchHighlight | null;
  highlightsForPage: (page: number) => Highlight[];
};

/** The mounted (virtualized) pages, absolutely positioned inside a box of the full book height. */
export function PageList({
  doc,
  layout,
  view,
  cssScale,
  canvasFilter,
  onSize,
  onRenderError,
  search,
  highlightsForPage,
}: PageListProps) {
  const pages = [];
  for (let i = view.first; i <= view.last; i++) {
    const width = layout.widths[i] ?? 0;
    pages.push(
      <PageView
        key={i}
        doc={doc}
        pageNumber={i + 1}
        cssScale={cssScale}
        left={(layout.contentWidth - width) / 2}
        top={layout.tops[i] ?? 0}
        width={width}
        height={layout.heights[i] ?? 0}
        canvasFilter={canvasFilter}
        onSize={onSize}
        onRenderError={onRenderError}
        highlightQuery={search?.query ?? ""}
        activeOrdinal={
          search?.activePage === i + 1 ? search.activeOrdinal : null
        }
        focusToken={search?.focusToken ?? 0}
        highlights={highlightsForPage(i + 1)}
      />,
    );
  }
  return <>{pages}</>;
}
