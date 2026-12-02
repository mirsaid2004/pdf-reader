import "server-only";

import { and, eq } from "drizzle-orm";

import { getDb } from "@/server/db";
import { books } from "@/server/db/schema";

import { bookIdSchema } from "../schemas";

/**
 * Ownership-checked lookup including storage keys (server use only).
 * Returns null for unknown ids, other users' books, and malformed ids.
 */
export async function getOwnedBookStorage(
  userId: string,
  bookId: string,
): Promise<{ fileKey: string; coverKey: string | null } | null> {
  if (!bookIdSchema.safeParse(bookId).success) return null;
  const [row] = await getDb()
    .select({ fileKey: books.fileKey, coverKey: books.coverKey })
    .from(books)
    .where(and(eq(books.id, bookId), eq(books.userId, userId)))
    .limit(1);
  return row ?? null;
}
