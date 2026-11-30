"use client";

import { useState, useTransition } from "react";

import {
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/toast";

import { setBookShelf } from "../actions/book-shelves";
import type { Shelf } from "../types";

type Props = {
  bookId: string;
  shelves: Pick<Shelf, "id" | "name" | "kind">[];
  initialShelfIds: string[];
};

/** Shelf checkboxes for the book menu (render inside a DropdownMenuContent). */
export function BookShelvesChecklist({
  bookId,
  shelves,
  initialShelfIds,
}: Props) {
  const [selected, setSelected] = useState(() => new Set(initialShelfIds));
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  const toggle = (shelfId: string, on: boolean) => {
    startTransition(async () => {
      const result = await setBookShelf({ bookId, shelfId, on });
      if (result.ok) setSelected(new Set(result.data.shelfIds));
      else
        toast({
          kind: "error",
          title: "Couldn’t update shelves",
          description: result.error,
        });
    });
  };

  return (
    <>
      <DropdownMenuLabel className="text-xs text-muted-foreground">
        Shelves
      </DropdownMenuLabel>
      {shelves.map((shelf) => (
        <DropdownMenuCheckboxItem
          key={shelf.id}
          checked={selected.has(shelf.id)}
          disabled={pending}
          // Keep the menu open so several shelves can be toggled.
          onSelect={(event) => event.preventDefault()}
          onCheckedChange={(on) => toggle(shelf.id, on === true)}
        >
          <span className="truncate">{shelf.name}</span>
        </DropdownMenuCheckboxItem>
      ))}
    </>
  );
}
