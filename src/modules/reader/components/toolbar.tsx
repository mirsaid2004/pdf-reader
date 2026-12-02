"use client";

import {
  ArrowLeftIcon,
  BookmarkIcon,
  ListTreeIcon,
  Maximize2Icon,
  Minimize2Icon,
  SearchIcon,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

import type { ReaderTheme } from "../lib/themes";
import { PageNavigator } from "./page-navigator";
import { ThemeSwatches } from "./theme-swatches";
import { ToolbarIconButton } from "./toolbar-icon-button";
import { ZoomControls } from "./zoom-controls";

type ToolbarProps = {
  visible: boolean;
  title: string;
  currentPage: number;
  pageCount: number;
  onGoToPage: (page: number) => void;
  zoomPercent: number;
  isFit: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitWidth: () => void;
  theme: ReaderTheme;
  onThemeChange: (theme: ReaderTheme) => void;
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onInteract: () => void;
  sidebarTab: "contents" | "search" | "bookmarks" | "highlights" | null;
  onToggleContents: () => void;
  onToggleSearch: () => void;
  bookmarked: boolean;
  onToggleBookmark: () => void;
};

export function Toolbar(props: ToolbarProps) {
  const {
    visible,
    title,
    currentPage,
    pageCount,
    onGoToPage,
    zoomPercent,
    isFit,
    canZoomIn,
    canZoomOut,
    onZoomIn,
    onZoomOut,
    onFitWidth,
    theme,
    onThemeChange,
    fullscreenSupported,
    isFullscreen,
    onToggleFullscreen,
    onInteract,
    sidebarTab,
    onToggleContents,
    onToggleSearch,
    bookmarked,
    onToggleBookmark,
  } = props;
  return (
    <div
      // `inert` keeps hidden controls out of the tab order and screen readers.
      inert={!visible}
      onFocusCapture={onInteract}
      className={`absolute inset-x-0 top-0 z-10 flex h-12 items-center gap-1 border-b border-border bg-background/95 px-2 text-foreground shadow-sm backdrop-blur transition-[transform,opacity] duration-200 ${
        visible ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0"
      }`}
    >
      <Button asChild variant="ghost" className="px-2 font-normal">
        <Link href="/library" aria-label="Back to library">
          <ArrowLeftIcon aria-hidden />
          <span className="hidden sm:inline">Library</span>
        </Link>
      </Button>

      <ToolbarIconButton
        aria-label="Table of contents"
        title="Table of contents (t)"
        aria-pressed={sidebarTab === "contents"}
        onClick={onToggleContents}
      >
        <ListTreeIcon aria-hidden />
      </ToolbarIconButton>
      <ToolbarIconButton
        aria-label="Search in book"
        title="Search in book (/ or Ctrl+F)"
        aria-pressed={sidebarTab === "search"}
        onClick={onToggleSearch}
      >
        <SearchIcon aria-hidden />
      </ToolbarIconButton>
      <ToolbarIconButton
        aria-label={
          bookmarked ? "Remove bookmark from this page" : "Bookmark this page"
        }
        title={bookmarked ? "Remove bookmark (b)" : "Bookmark this page (b)"}
        aria-pressed={bookmarked}
        onClick={onToggleBookmark}
      >
        <BookmarkIcon
          aria-hidden
          className={bookmarked ? "fill-current" : undefined}
        />
      </ToolbarIconButton>

      <h1 className="mx-2 hidden min-w-0 flex-1 truncate text-sm font-medium md:block">
        {title}
      </h1>
      <div className="flex-1 md:hidden" />

      <PageNavigator
        currentPage={currentPage}
        pageCount={pageCount}
        onGoToPage={onGoToPage}
      />
      <ZoomControls
        zoomPercent={zoomPercent}
        isFit={isFit}
        canZoomIn={canZoomIn}
        canZoomOut={canZoomOut}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onFitWidth={onFitWidth}
      />
      <ThemeSwatches theme={theme} onThemeChange={onThemeChange} />

      {fullscreenSupported && (
        <ToolbarIconButton
          className="hidden sm:inline-flex"
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          aria-pressed={isFullscreen}
          onClick={onToggleFullscreen}
        >
          {isFullscreen ? (
            <Minimize2Icon aria-hidden />
          ) : (
            <Maximize2Icon aria-hidden />
          )}
        </ToolbarIconButton>
      )}
    </div>
  );
}
