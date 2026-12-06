import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import { and, eq } from "drizzle-orm";

import { bookPdfKey } from "../../src/lib/storage-keys";
import { DEFAULT_SHELVES } from "../../src/server/db/schema";

import { schema, testDb } from "./db";
import { deletePrefix, putObject } from "./r2";
import { SAMPLE_BOOK, SAMPLE_OUTLINE, SAMPLE_PDF } from "./sample-book";

export type TestUser = {
  id: string;
  name: string;
  email: string;
  sessionToken: string;
};

/** A fresh user with the default shelves and a signed-in database session. */
export async function createTestUser(): Promise<TestUser> {
  const db = testDb();
  const id = randomUUID();
  const name = "E2E Reader";
  const email = `e2e+${id}@example.test`;
  const sessionToken = randomBytes(32).toString("hex");
  await db.batch([
    db.insert(schema.users).values({ id, name, email }),
    db
      .insert(schema.shelves)
      .values(DEFAULT_SHELVES.map((s) => ({ ...s, userId: id }))),
    db.insert(schema.sessions).values({
      sessionToken,
      userId: id,
      expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    }),
  ]);
  return { id, name, email, sessionToken };
}

/** Removes the user (everything else cascades) and their files. */
export async function deleteTestUser(userId: string): Promise<void> {
  await testDb().delete(schema.users).where(eq(schema.users.id, userId));
  await deletePrefix(`users/${userId}/`);
}

let pdfBytes: Uint8Array | undefined;

/** Puts the sample PDF in the bucket and inserts its row, as an upload would. */
export async function seedBook(
  userId: string,
  overrides: { title?: string; author?: string | null } = {},
): Promise<{ id: string; title: string }> {
  pdfBytes ??= new Uint8Array(readFileSync(SAMPLE_PDF));
  const id = randomUUID();
  const fileKey = bookPdfKey(userId, id);
  const title = overrides.title ?? SAMPLE_BOOK.title;
  await putObject(fileKey, pdfBytes, "application/pdf");
  await testDb()
    .insert(schema.books)
    .values({
      id,
      userId,
      title,
      author:
        overrides.author === undefined ? SAMPLE_BOOK.author : overrides.author,
      fileKey,
      coverKey: null,
      pageCount: SAMPLE_BOOK.pageCount,
      fileSize: pdfBytes.byteLength,
      hasTextLayer: true,
      outline: SAMPLE_OUTLINE,
    });
  return { id, title };
}

/** Names of the shelves a book is on. */
export async function bookShelfNames(bookId: string): Promise<string[]> {
  const rows = await testDb()
    .select({ name: schema.shelves.name })
    .from(schema.shelfBooks)
    .innerJoin(schema.shelves, eq(schema.shelves.id, schema.shelfBooks.shelfId))
    .where(eq(schema.shelfBooks.bookId, bookId));
  return rows.map((r) => r.name).sort();
}

/** Notes of a book's saved highlights (null for highlights without one). */
export async function highlightNotes(
  bookId: string,
): Promise<(string | null)[]> {
  const rows = await testDb()
    .select({ note: schema.highlights.note })
    .from(schema.highlights)
    .where(eq(schema.highlights.bookId, bookId));
  return rows.map((r) => r.note);
}

export async function savedPage(
  userId: string,
  bookId: string,
): Promise<number | null> {
  const [row] = await testDb()
    .select({ page: schema.readingProgress.currentPage })
    .from(schema.readingProgress)
    .where(
      and(
        eq(schema.readingProgress.userId, userId),
        eq(schema.readingProgress.bookId, bookId),
      ),
    );
  return row?.page ?? null;
}
