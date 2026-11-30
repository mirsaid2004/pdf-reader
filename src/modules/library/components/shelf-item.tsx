"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { EllipsisIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

import { deleteShelf, renameShelf } from "../actions/shelves";
import { libraryHref } from "../lib/library-href";
import type { Shelf } from "../types";

type Mode = "view" | "rename" | "confirm-delete";

type ShelfItemProps = {
  shelf: Shelf;
  active: boolean;
  q: string;
  /** Switch the library view to this shelf (null = all books), client-side. */
  onSelect: (shelfId: string | null) => void;
};

/** One sidebar row: link + count, with rename (all shelves) and delete (custom only). */
export function ShelfItem({ shelf, active, q, onSelect }: ShelfItemProps) {
  const [mode, setMode] = useState<Mode>("view");
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  const backToView = () => {
    setMode("view");
    setError(null);
  };

  if (mode === "rename") {
    return (
      <form
        className="flex flex-col gap-1"
        onSubmit={(event) => {
          event.preventDefault();
          const name = String(
            new FormData(event.currentTarget).get("name") ?? "",
          );
          startTransition(async () => {
            const result = await renameShelf(shelf.id, name);
            if (!result.ok) return setError(result.error);
            backToView();
          });
        }}
      >
        <Input
          name="name"
          defaultValue={shelf.name}
          autoFocus
          required
          maxLength={40}
          aria-label={`Rename ${shelf.name}`}
          disabled={pending}
          onKeyDown={(event) => event.key === "Escape" && backToView()}
          className="h-8 md:text-sm"
        />
        <div className="flex gap-2 text-xs">
          <Button type="submit" size="xs" disabled={pending}>
            Save
          </Button>
          <Button
            type="button"
            variant="link"
            size="xs"
            onClick={backToView}
            className="text-muted-foreground"
          >
            Cancel
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
      </form>
    );
  }

  if (mode === "confirm-delete") {
    return (
      <div className="flex flex-col gap-1 rounded-lg border border-destructive/30 p-2 text-xs">
        <p>Delete “{shelf.name}”? Its books stay in your library.</p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="destructive"
            size="xs"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await deleteShelf(shelf.id);
                if (!result.ok) {
                  toast({
                    kind: "error",
                    title: "Couldn’t delete the shelf",
                    description: result.error,
                  });
                  return;
                }
                toast({
                  kind: "success",
                  title: "Shelf deleted",
                  description: shelf.name,
                });
                if (active) onSelect(null);
                backToView();
              })
            }
          >
            {pending ? "Deleting…" : "Delete"}
          </Button>
          <Button
            type="button"
            variant="link"
            size="xs"
            onClick={backToView}
            className="text-muted-foreground"
          >
            Cancel
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center rounded-lg ${active ? "bg-accent font-medium" : "hover:bg-muted"}`}
    >
      <Link
        href={libraryHref({ shelf: shelf.id, q })}
        aria-current={active ? "page" : undefined}
        onClick={(event) => {
          // Plain click: switch in memory. Modified clicks keep the real link.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button)
            return;
          event.preventDefault();
          onSelect(shelf.id);
        }}
        className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3 py-1.5 text-sm"
      >
        <span className="truncate">{shelf.name}</span>
        <span className="text-xs text-muted-foreground">{shelf.bookCount}</span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Options for ${shelf.name}`}
          className="mr-1 flex size-6 items-center justify-center rounded text-muted-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          <EllipsisIcon className="size-4" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-48"
          // Both actions swap this row for a form; don't pull focus back to the (gone) trigger.
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <DropdownMenuItem onSelect={() => setMode("rename")}>
            Rename
          </DropdownMenuItem>
          {shelf.kind === null && (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => setMode("confirm-delete")}
            >
              Delete…
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
