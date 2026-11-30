"use client";

import { XIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import type { BookmarksState } from "../hooks/use-bookmarks";

type BookmarksPanelProps = {
  bookmarks: BookmarksState;
  currentPage: number;
  onGoToPage: (page: number) => void;
};

export function BookmarksPanel({
  bookmarks,
  currentPage,
  onGoToPage,
}: BookmarksPanelProps) {
  const { items } = bookmarks;

  return (
    <div className="flex flex-col">
      {items.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">
          No bookmarks yet. Press{" "}
          <kbd className="rounded border border-foreground/20 px-1 text-xs">
            b
          </kbd>{" "}
          or use the bookmark button in the toolbar to mark page {currentPage}.
        </p>
      ) : (
        <ul className="py-1">
          {items.map((item) => (
            <BookmarkRow
              key={item.id}
              page={item.page}
              label={item.label}
              current={item.page === currentPage}
              onGo={() => onGoToPage(item.page)}
              onLabel={(label) => void bookmarks.setLabel(item.id, label)}
              onRemove={() => void bookmarks.remove(item.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function BookmarkRow(props: {
  page: number;
  label: string | null;
  current: boolean;
  onGo: () => void;
  onLabel: (label: string) => void;
  onRemove: () => void;
}) {
  const { page, label, current, onGo, onLabel, onRemove } = props;
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <li
      className={`flex items-center gap-1 px-2 py-1 ${current ? "bg-accent" : ""}`}
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onGo}
        className="w-14 shrink-0 justify-start px-1 tabular-nums"
        aria-label={`Go to page ${page}`}
      >
        p. {page}
      </Button>
      <input
        value={draft ?? label ?? ""}
        placeholder="Add a label"
        aria-label={`Label for the bookmark on page ${page}`}
        maxLength={200}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          if (draft !== null) onLabel(draft);
          setDraft(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          else if (event.key === "Escape") {
            setDraft(null);
            event.currentTarget.blur();
          }
        }}
        className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-2 py-1 text-sm outline-none placeholder:text-foreground/40 hover:border-input focus:border-ring"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        onClick={onRemove}
        aria-label={`Remove the bookmark on page ${page}`}
        className="size-7 text-muted-foreground hover:text-destructive"
      >
        <XIcon aria-hidden />
      </Button>
    </li>
  );
}
