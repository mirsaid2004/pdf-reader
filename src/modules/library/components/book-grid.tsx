import Link from "next/link";

import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { DeleteBookButton, BookCard, type LibraryBook } from "@/modules/books";

import type { Shelf } from "../types";
import { BookShelvesChecklist } from "./book-shelves-checklist";

export function BookGrid({
  books,
  shelves,
}: {
  books: LibraryBook[];
  shelves: Shelf[];
}) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {books.map((book) => (
        <li key={book.id}>
          <BookCard
            book={book}
            menu={
              <DropdownMenu label={`Options for ${book.title}`}>
                <BookShelvesChecklist
                  bookId={book.id}
                  shelves={shelves}
                  initialShelfIds={book.shelfIds}
                />
                <Link
                  href={`/books/${book.id}/highlights`}
                  className="mt-1 block rounded-lg px-3 py-1.5 hover:bg-foreground/5"
                >
                  My highlights
                </Link>
                <div className="mt-1 border-t border-foreground/10 px-3 pt-2">
                  <DeleteBookButton bookId={book.id} title={book.title} />
                </div>
              </DropdownMenu>
            }
          />
        </li>
      ))}
    </ul>
  );
}
