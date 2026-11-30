import "server-only";

import { and, eq } from "drizzle-orm";

import { getDb } from "@/server/db";
import { books } from "@/server/db/schema";

import { bookIdSchema } from "../schemas";
import type { OutlineItem, ReaderBook } from "../types";

/**
 * Ownership-checked lookup for the reader. Returns null for unknown ids,
 * other users' books, and malformed ids (so callers 404 without leaking).
 */
export async function getReaderBook(
  userId: string,
  bookId: string,
): Promise<{
  book: ReaderBook;
  fileKey: string;
  outline: OutlineItem[] | null;
} | null> {
  if (!bookIdSchema.safeParse(bookId).success) return null;
  const [row] = await getDb()
    .select({
      id: books.id,
      title: books.title,
      author: books.author,
      pageCount: books.pageCount,
      hasTextLayer: books.hasTextLayer,
      fileKey: books.fileKey,
      outline: books.outline,
    })
    .from(books)
    .where(and(eq(books.id, bookId), eq(books.userId, userId)))
    .limit(1);
  if (!row) return null;
  const { fileKey, outline, ...book } = row;
  return { book, fileKey, outline };
}
