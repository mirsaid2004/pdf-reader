import { sql } from "drizzle-orm";

import { testDb } from "./support/db";
import { assertSafeTestEnv } from "./support/env";
import { checkBucket } from "./support/r2";

/** Fails fast, with a useful message, when the test environment isn't ready. */
export default async function globalSetup(): Promise<void> {
  assertSafeTestEnv();
  try {
    await testDb().execute(sql`select 1 from books limit 1`);
  } catch (error) {
    throw new Error(
      `E2E: the test database isn't reachable or isn't migrated. Run \`npm run db:migrate:test\`. (${String(error)})`,
    );
  }
  try {
    await checkBucket();
  } catch (error) {
    throw new Error(
      `E2E: the test bucket isn't reachable with the test credentials. Run \`npm run r2:check:test\`. (${String(error)})`,
    );
  }
}
