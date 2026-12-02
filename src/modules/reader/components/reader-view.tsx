"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { useCallback, useEffect, useRef, useState } from "react";

import { useToast } from "@/components/ui/toast";
import { useStoredState } from "@/lib/use-stored-state";
import {
  type Bookmark,
  type BookmarkActions,
  type Highlight,
  type HighlightActions,
  HighlightPopover,
  SelectionBar,
  useBookmarks,
  useHighlights,
} from "@/modules/annotations";
import type { OutlineItem, ReaderBook } from "@/modules/books";

import { useAutoHideToolbar } from "../hooks/use-auto-hide-toolbar";
import { useBookSearch } from "../hooks/use-book-search";
import { useElementSize } from "../hooks/use-element-size";
import { useFullscreen } from "../hooks/use-fullscreen";
import { useHighlightInteraction } from "../hooks/use-highlight-interaction";
import { useMediaQuery } from "../hooks/use-media-query";
import { useReaderKeys } from "../hooks/use-reader-keys";
import { useReaderSidebar } from "../hooks/use-reader-sidebar";
import { useReaderZoom } from "../hooks/use-reader-zoom";
import { useReadingTracker } from "../hooks/use-reading-tracker";
import { useTouchGestures } from "../hooks/use-touch-gestures";
import { useVirtualPages, type PageSize } from "../hooks/use-virtual-pages";
import { isReaderTheme, THEME_STYLES, type ReaderTheme } from "../lib/themes";
import { clamp } from "../lib/zoom";
import { PageList } from "./page-list";
import { ReaderSidebar } from "./reader-sidebar";
import { Toolbar } from "./toolbar";

/** Share of the width at each side where a tap turns the page. */
const EDGE_TAP_FRACTION = 0.22;

type ReaderViewProps = {
  book: ReaderBook;
  outline: OutlineItem[] | null;
  initialBookmarks: Bookmark[];
  initialHighlights: Highlight[];
  bookmarkActions?: BookmarkActions;
  highlightActions?: HighlightActions;
  doc: PDFDocumentProxy;
  firstPage: PageSize;
  initialPage: number;
  onPageChange: (page: number) => void;
  onRenderError: () => void;
};

export function ReaderView({
  book,
  outline,
  initialBookmarks,
  initialHighlights,
  bookmarkActions,
  highlightActions,
  doc,
  firstPage,
  initialPage,
  onPageChange,
  onRenderError,
}: ReaderViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const size = useElementSize(scroller);

  const [themeValue, setTheme] = useStoredState("reader:theme", "light");
  const theme: ReaderTheme = isReaderTheme(themeValue) ? themeValue : "light";
  const themeStyle = THEME_STYLES[theme];

  const zoom = useReaderZoom({
    viewWidth: size.width,
    pageWidth: firstPage.width,
  });
  const { layout, view, reportSize, scrollToPage } = useVirtualPages({
    el: scroller,
    size,
    pageCount: book.pageCount,
    defaultSize: firstPage,
    scale: zoom.cssScale,
    initialPage,
  });

  const goToPage = useCallback(
    (page: number) => scrollToPage(clamp(page, 1, book.pageCount)),
    [scrollToPage, book.pageCount],
  );
  const { current: currentPage } = view;

  useReadingTracker({ bookId: book.id, initialPage, currentPage });

  const sidebar = useReaderSidebar(goToPage);
  const search = useBookSearch({
    bookId: book.id,
    doc,
    pageCount: book.pageCount,
    currentPage,
    enabled: book.hasTextLayer,
    onGoToPage: sidebar.goToPageFromSidebar,
  });

  const { toast } = useToast();
  const reportSaveError = useCallback(
    (message: string) =>
      toast({
        kind: "error",
        title: "Couldn’t save your change",
        description: message,
      }),
    [toast],
  );
  const bookmarks = useBookmarks({
    bookId: book.id,
    initial: initialBookmarks,
    actions: bookmarkActions,
    onError: reportSaveError,
  });
  const highlights = useHighlights({
    bookId: book.id,
    initial: initialHighlights,
    actions: highlightActions,
    onError: reportSaveError,
  });
  const interaction = useHighlightInteraction(scroller, highlights);

  // Keep ?page=N in the URL so a refresh stays put, and tell the parent so a
  // hidden-then-shown route resumes here.
  useEffect(() => {
    const id = setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.set("page", String(currentPage));
      window.history.replaceState(window.history.state, "", url);
      onPageChange(currentPage);
    }, 400);
    return () => clearTimeout(id);
  }, [currentPage, onPageChange]);

  const fullscreen = useFullscreen(rootRef);
  const coarsePointer = useMediaQuery("(pointer: coarse)");
  const toolbar = useAutoHideToolbar(fullscreen.active || coarsePointer);

  useReaderKeys({
    previousPage: () => goToPage(currentPage - 1),
    nextPage: () => goToPage(currentPage + 1),
    firstPage: () => goToPage(1),
    lastPage: () => goToPage(book.pageCount),
    zoomIn: () => zoom.stepZoom(1),
    zoomOut: () => zoom.stepZoom(-1),
    toggleFullscreen: fullscreen.toggle,
    openSearch: () => sidebar.open("search"),
    toggleContents: () => sidebar.toggle("contents"),
    closeSidebar: () => {
      if (sidebar.tab) sidebar.close();
    },
    toggleBookmark: () => void bookmarks.toggleAt(currentPage),
  });

  useEffect(() => {
    scroller?.focus({ preventScroll: true });
  }, [scroller]);

  // Touch: tap the edges to turn pages, tap the centre to toggle the toolbar, pinch to zoom.
  const touch = useTouchGestures({
    zoom: zoom.zoom,
    onPinch: zoom.setPinchZoom,
    onPinchEnd: zoom.endPinch,
    onTap: (event) => {
      // A tap on a highlight opens it (the click handler does that).
      if (interaction.findHighlightAt(event.clientX, event.clientY)) return;
      const rect = event.currentTarget.getBoundingClientRect();
      const fraction = (event.clientX - rect.left) / rect.width;
      if (fraction < EDGE_TAP_FRACTION) goToPage(currentPage - 1);
      else if (fraction > 1 - EDGE_TAP_FRACTION) goToPage(currentPage + 1);
      else if (toolbar.visible) toolbar.hide();
      else toolbar.show();
    },
  });

  const { popover, popoverHighlight } = interaction;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50"
      style={{ background: themeStyle.surface }}
    >
      <Toolbar
        visible={toolbar.visible}
        title={book.title}
        currentPage={currentPage}
        pageCount={book.pageCount}
        onGoToPage={goToPage}
        zoomPercent={Math.round(zoom.zoom * 100)}
        isFit={zoom.isFit}
        canZoomIn={zoom.canZoomIn}
        canZoomOut={zoom.canZoomOut}
        onZoomIn={() => zoom.stepZoom(1)}
        onZoomOut={() => zoom.stepZoom(-1)}
        onFitWidth={zoom.fitWidth}
        theme={theme}
        onThemeChange={setTheme}
        fullscreenSupported={fullscreen.supported}
        isFullscreen={fullscreen.active}
        onToggleFullscreen={fullscreen.toggle}
        onInteract={toolbar.show}
        sidebarTab={sidebar.tab}
        onToggleContents={() => sidebar.toggle("contents")}
        onToggleSearch={() => sidebar.toggle("search")}
        bookmarked={bookmarks.has(currentPage)}
        onToggleBookmark={() => void bookmarks.toggleAt(currentPage)}
      />
      <div className="absolute inset-0 flex">
        {sidebar.tab && (
          <ReaderSidebar
            tab={sidebar.tab}
            onTabChange={sidebar.open}
            onClose={sidebar.close}
            docked={sidebar.docked}
            outline={outline}
            currentPage={currentPage}
            onGoToPage={sidebar.goToPageFromSidebar}
            hasTextLayer={book.hasTextLayer}
            search={search}
            searchFocusSignal={sidebar.searchFocusSignal}
            bookId={book.id}
            bookmarks={bookmarks}
            highlights={highlights}
          />
        )}
        <div
          ref={setScroller}
          tabIndex={0}
          role="document"
          aria-label={`${book.title}, ${book.pageCount} pages`}
          // pan-x/pan-y hands pinch gestures to us instead of zooming the whole page.
          style={{ touchAction: "pan-x pan-y" }}
          className="relative h-full min-w-0 flex-1 overflow-auto overscroll-contain outline-none"
          onClick={(event) => interaction.openAt(event.clientX, event.clientY)}
          {...touch}
        >
          <div
            className="relative"
            style={{ width: layout.contentWidth, height: layout.totalHeight }}
          >
            {scroller && size.width > 0 && (
              <PageList
                doc={doc}
                layout={layout}
                view={view}
                cssScale={zoom.cssScale}
                canvasFilter={themeStyle.canvasFilter}
                onSize={reportSize}
                onRenderError={onRenderError}
                search={search.highlight}
                highlightsForPage={highlights.forPage}
              />
            )}
          </div>
        </div>
      </div>

      {interaction.selection && !popover && (
        <SelectionBar
          selection={interaction.selection}
          touch={coarsePointer}
          onHighlight={(color) =>
            void interaction.highlightSelection(color, false)
          }
          onAddNote={() => void interaction.highlightSelection("yellow", true)}
        />
      )}
      {popover && popoverHighlight && (
        <HighlightPopover
          key={popover.id}
          highlight={popoverHighlight}
          anchor={popover.anchor}
          autoFocusNote={popover.focusNote}
          onClose={interaction.closePopover}
          onColor={(color) => void highlights.update(popover.id, { color })}
          onNote={(note) => void highlights.update(popover.id, { note })}
          onDelete={() => {
            interaction.closePopover();
            void highlights.remove(popover.id);
          }}
        />
      )}
    </div>
  );
}
