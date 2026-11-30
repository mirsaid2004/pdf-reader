"use client";

import { EllipsisIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DeleteBookDialog, type LibraryBook } from "@/modules/books";

import type { Shelf } from "../types";
import { BookShelvesChecklist } from "./book-shelves-checklist";

/** The "⋯" menu on a book card: shelves, highlights, delete. */
export function BookMenu({
  book,
  shelves,
}: {
  book: LibraryBook;
  shelves: Shelf[];
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Options for ${book.title}`}
          className="flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground shadow ring-1 ring-foreground/10 outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-ring"
        >
          <EllipsisIcon className="size-4" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <BookShelvesChecklist
            bookId={book.id}
            shelves={shelves}
            initialShelfIds={book.shelfIds}
          />
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={`/books/${book.id}/highlights`}>My highlights</Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setConfirmDelete(true)}
          >
            Delete…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DeleteBookDialog
        bookId={book.id}
        title={book.title}
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
      />
    </>
  );
}
