"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState } from "react";

import { Input } from "@/components/ui/input";

import { ToolbarIconButton } from "./toolbar-icon-button";

type PageNavigatorProps = {
  currentPage: number;
  pageCount: number;
  onGoToPage: (page: number) => void;
};

/** Previous / page number field / next. The field commits on Enter. */
export function PageNavigator({
  currentPage,
  pageCount,
  onGoToPage,
}: PageNavigatorProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commitDraft = () => {
    const page = Number.parseInt(draft ?? "", 10);
    if (Number.isFinite(page))
      onGoToPage(Math.min(Math.max(page, 1), pageCount));
    setDraft(null);
  };

  return (
    <div className="flex items-center gap-0.5">
      <ToolbarIconButton
        aria-label="Previous page"
        disabled={currentPage <= 1}
        onClick={() => onGoToPage(currentPage - 1)}
      >
        <ChevronLeftIcon aria-hidden />
      </ToolbarIconButton>
      <label className="flex items-center gap-1 text-sm tabular-nums">
        <span className="sr-only">Page</span>
        <Input
          inputMode="numeric"
          value={draft ?? String(currentPage)}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => setDraft(event.target.value.replace(/\D/g, ""))}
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
      <ToolbarIconButton
        aria-label="Next page"
        disabled={currentPage >= pageCount}
        onClick={() => onGoToPage(currentPage + 1)}
      >
        <ChevronRightIcon aria-hidden />
      </ToolbarIconButton>
    </div>
  );
}
