"use client";

import { XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  HighlightsPanel,
  type HighlightsState,
  BookmarksPanel,
  type BookmarksState,
} from "@/modules/annotations";
import type { OutlineItem } from "@/modules/books";

import type { BookSearch } from "../hooks/use-book-search";
import { SearchPanel } from "./search-panel";
import { TocPanel } from "./toc-panel";

export type SidebarTab = "contents" | "search" | "bookmarks" | "highlights";

type ReaderSidebarProps = {
  tab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onClose: () => void;
  /** Docked beside the page (wide screens) or an overlay drawer (narrow ones). */
  docked: boolean;
  outline: OutlineItem[] | null;
  currentPage: number;
  onGoToPage: (page: number) => void;
  hasTextLayer: boolean;
  search: BookSearch;
  searchFocusSignal: number;
  bookId: string;
  bookmarks: BookmarksState;
  highlights: HighlightsState;
};

const TABS: { id: SidebarTab; label: string }[] = [
  { id: "contents", label: "Contents" },
  { id: "search", label: "Search" },
  { id: "bookmarks", label: "Bookmarks" },
  { id: "highlights", label: "Highlights" },
];

export function ReaderSidebar(props: ReaderSidebarProps) {
  const {
    tab,
    onTabChange,
    onClose,
    docked,
    outline,
    currentPage,
    onGoToPage,
    hasTextLayer,
    search,
    searchFocusSignal,
    bookId,
    bookmarks,
    highlights,
  } = props;

  return (
    <>
      {!docked && (
        // Backdrop for the overlay drawer.
        <div
          className="fixed inset-x-0 top-12 bottom-0 z-10 bg-black/40"
          onClick={onClose}
          aria-hidden
        />
      )}
      <aside
        aria-label="Contents and search"
        className={
          docked
            ? "relative z-0 flex h-full w-84 shrink-0 flex-col border-r bg-background pt-12 text-foreground"
            : "fixed top-12 bottom-0 left-0 z-20 flex w-[min(22rem,88vw)] flex-col bg-background text-foreground shadow-xl"
        }
      >
        <Tabs
          value={tab}
          onValueChange={(value) => onTabChange(value as SidebarTab)}
          className="min-h-0 flex-1 gap-0"
        >
          <div className="flex items-center justify-between border-b px-2">
            <TabsList
              variant="line"
              aria-label="Sidebar sections"
              className="h-auto min-w-0 flex-1 gap-0 p-0"
            >
              {TABS.map(({ id, label }) => (
                <TabsTrigger
                  key={id}
                  value={id}
                  className="min-w-0 truncate px-1 py-2.5 text-xs font-normal group-data-[orientation=horizontal]/tabs:after:bottom-0 data-[state=active]:font-medium"
                >
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              aria-label="Close sidebar"
            >
              <XIcon aria-hidden />
            </Button>
          </div>

          {/* All panels stay mounted (forceMount) so scroll position, expanded sections and search state survive tab switches. */}
          <TabsContent
            value="contents"
            forceMount
            className="min-h-0 overflow-y-auto data-[state=inactive]:hidden"
          >
            <TocPanel
              outline={outline}
              currentPage={currentPage}
              onGoToPage={onGoToPage}
              visible={tab === "contents"}
            />
          </TabsContent>
          <TabsContent
            value="search"
            forceMount
            className="min-h-0 data-[state=inactive]:hidden"
          >
            <SearchPanel
              search={search}
              hasTextLayer={hasTextLayer}
              active={tab === "search"}
              focusSignal={searchFocusSignal}
              onClose={onClose}
            />
          </TabsContent>
          <TabsContent
            value="bookmarks"
            forceMount
            className="min-h-0 overflow-y-auto data-[state=inactive]:hidden"
          >
            <BookmarksPanel
              bookmarks={bookmarks}
              currentPage={currentPage}
              onGoToPage={onGoToPage}
            />
          </TabsContent>
          <TabsContent
            value="highlights"
            forceMount
            className="min-h-0 overflow-y-auto data-[state=inactive]:hidden"
          >
            <HighlightsPanel
              bookId={bookId}
              highlights={highlights}
              currentPage={currentPage}
              onGoToPage={onGoToPage}
            />
          </TabsContent>
        </Tabs>
      </aside>
    </>
  );
}
