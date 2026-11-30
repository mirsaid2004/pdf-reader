"use client";

import {
  ArrowLeftIcon,
  BookmarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ListTreeIcon,
  Maximize2Icon,
  Minimize2Icon,
  MinusIcon,
  PlusIcon,
  SearchIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { READER_THEMES, THEME_STYLES, type ReaderTheme } from "../lib/themes";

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

/** Ghost icon button; `aria-pressed` toggles get the pressed surface. */
const iconProps = {
  type: "button",
  variant: "ghost",
  size: "icon",
  className: "aria-pressed:bg-accent",
} as const;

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
  const [draft, setDraft] = useState<string | null>(null);

  const commitDraft = () => {
    const page = Number.parseInt(draft ?? "", 10);
    if (Number.isFinite(page))
      onGoToPage(Math.min(Math.max(page, 1), pageCount));
    setDraft(null);
  };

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

      <Button
        {...iconProps}
        aria-label="Table of contents"
        title="Table of contents (t)"
        aria-pressed={sidebarTab === "contents"}
        onClick={onToggleContents}
      >
        <ListTreeIcon aria-hidden />
      </Button>
      <Button
        {...iconProps}
        aria-label="Search in book"
        title="Search in book (/ or Ctrl+F)"
        aria-pressed={sidebarTab === "search"}
        onClick={onToggleSearch}
      >
        <SearchIcon aria-hidden />
      </Button>
      <Button
        {...iconProps}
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
      </Button>

      <h1 className="mx-2 hidden min-w-0 flex-1 truncate text-sm font-medium md:block">
        {title}
      </h1>
      <div className="flex-1 md:hidden" />

      <div className="flex items-center gap-0.5">
        <Button
          {...iconProps}
          aria-label="Previous page"
          disabled={currentPage <= 1}
          onClick={() => onGoToPage(currentPage - 1)}
        >
          <ChevronLeftIcon aria-hidden />
        </Button>
        <label className="flex items-center gap-1 text-sm tabular-nums">
          <span className="sr-only">Page</span>
          <Input
            inputMode="numeric"
            value={draft ?? String(currentPage)}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) =>
              setDraft(event.target.value.replace(/\D/g, ""))
            }
            onBlur={() => setDraft(null)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                commitDraft();
                event.currentTarget.blur();
              } else if (event.key === "Escape") {
                setDraft(null);
                event.currentTarget.blur();
              }
            }}
            className="h-8 w-12 px-1 text-center md:text-sm"
          />
          <span className="whitespace-nowrap text-muted-foreground">
            / {pageCount}
          </span>
        </label>
        <Button
          {...iconProps}
          aria-label="Next page"
          disabled={currentPage >= pageCount}
          onClick={() => onGoToPage(currentPage + 1)}
        >
          <ChevronRightIcon aria-hidden />
        </Button>
      </div>

      <div className="ml-1 flex items-center gap-0.5">
        <Button
          {...iconProps}
          className="hidden sm:inline-flex"
          aria-label="Zoom out"
          disabled={!canZoomOut}
          onClick={onZoomOut}
        >
          <MinusIcon aria-hidden />
        </Button>
        <span
          className="hidden w-11 text-center text-xs text-muted-foreground tabular-nums sm:inline"
          aria-live="polite"
        >
          {zoomPercent}%
        </span>
        <Button
          {...iconProps}
          className="hidden sm:inline-flex"
          aria-label="Zoom in"
          disabled={!canZoomIn}
          onClick={onZoomIn}
        >
          <PlusIcon aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={onFitWidth}
          aria-pressed={isFit}
          className="px-2 text-xs aria-pressed:bg-accent"
        >
          Fit
        </Button>
      </div>

      <div
        role="radiogroup"
        aria-label="Page theme"
        className="ml-1 flex items-center gap-1 px-1"
      >
        {READER_THEMES.map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={theme === name}
            aria-label={`${THEME_STYLES[name].label} theme`}
            title={`${THEME_STYLES[name].label} theme`}
            onClick={() => onThemeChange(name)}
            style={{ background: THEME_STYLES[name].swatch }}
            className={`size-5 rounded-full border border-foreground/30 ${
              theme === name
                ? "ring-2 ring-foreground ring-offset-1 ring-offset-background"
                : ""
            }`}
          />
        ))}
      </div>

      {fullscreenSupported && (
        <Button
          {...iconProps}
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
        </Button>
      )}
    </div>
  );
}
