import { BookCard, type LibraryBook } from "@/modules/books";

import type { Shelf } from "../types";
import { BookMenu } from "./book-menu";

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
            menu={<BookMenu book={book} shelves={shelves} />}
          />
        </li>
      ))}
    </ul>
  );
}
