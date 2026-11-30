import "server-only";

import { asc, eq, sql } from "drizzle-orm";

import { getDb } from "@/server/db";
import { insertDefaultShelves } from "@/server/db/default-shelves";
import { DEFAULT_SHELVES, shelfBooks, shelves } from "@/server/db/schema";

import type { Shelf } from "../types";

async function selectShelves(userId: string): Promise<Shelf[]> {
  return (
    getDb()
      .select({
        id: shelves.id,
        name: shelves.name,
        kind: shelves.kind,
        bookCount: sql<number>`count(${shelfBooks.bookId})::int`,
      })
      .from(shelves)
      .leftJoin(shelfBooks, eq(shelfBooks.shelfId, shelves.id))
      .where(eq(shelves.userId, userId))
      .groupBy(shelves.id)
      // System shelves first (in enum order), then custom shelves by creation.
      .orderBy(sql`${shelves.kind} asc nulls last`, asc(shelves.createdAt))
  );
}

/**
 * Lists a user's shelves with book counts. Self-heals if default shelves are
 * missing (e.g. the createUser event failed after the user row was inserted).
 */
export async function getUserShelves(userId: string): Promise<Shelf[]> {
  const rows = await selectShelves(userId);
  const systemCount = rows.filter((shelf) => shelf.kind !== null).length;
  if (systemCount >= DEFAULT_SHELVES.length) return rows;

  await insertDefaultShelves(getDb(), userId);
  return selectShelves(userId);
}
