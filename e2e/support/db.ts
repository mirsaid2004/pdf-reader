import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";

import * as schema from "../../src/server/db/schema";

import { loadTestEnv } from "./env";

export { schema };

let db: NeonHttpDatabase<typeof schema> | undefined;

/** Drizzle client for the test database (same settings as the app's). */
export function testDb(): NeonHttpDatabase<typeof schema> {
  if (!db) {
    loadTestEnv();
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("E2E: DATABASE_URL is not set.");
    db = drizzle({ client: neon(url), schema, casing: "snake_case" });
  }
  return db;
}
