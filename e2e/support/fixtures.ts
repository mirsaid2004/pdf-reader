import { test as base, expect, type Page } from "@playwright/test";

import { BASE_URL } from "./env";
import {
  createTestUser,
  deleteTestUser,
  seedBook,
  type TestUser,
} from "./seed";

type Fixtures = {
  /** A fresh, signed-in user; deleted (with their files) after the test. */
  user: TestUser;
  /** The sample book in that user's library. */
  book: { id: string; title: string };
};

// Fixture callbacks name the setter `provide`: `use` trips the React hooks lint.
export const test = base.extend<Fixtures>({
  user: async ({ context }, provide) => {
    const user = await createTestUser();
    await context.addCookies([
      {
        name: "authjs.session-token",
        value: user.sessionToken,
        url: BASE_URL,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    try {
      await provide(user);
    } finally {
      await deleteTestUser(user.id);
    }
  },
  book: async ({ user }, provide) => {
    await provide(await seedBook(user.id));
  },
});

export { expect };

/** Opens the reader and waits for the first page to render. */
export async function openReader(
  page: Page,
  bookId: string,
  query = "",
): Promise<void> {
  await page.goto(`/read/${bookId}${query}`);
  await expect(page.locator(".pdf-page canvas").first()).toBeVisible({
    timeout: 20_000,
  });
}

/**
 * Resolves when the next Server Action request finishes. Optimistic UI updates
 * before the action is saved, so wait on this before reloading or checking the
 * database, or the reload can cancel the request.
 */
export function serverActionDone(page: Page) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      response.request().headers()["next-action"] !== undefined,
  );
}

/** The page number shown in the toolbar's page field. */
export function pageField(page: Page) {
  // The label also holds "/ N", so match the start only.
  return page.getByRole("textbox", { name: /^Page\b/ });
}

/** Selects the whole text-layer span on `pageNumber` that contains `text`. */
export async function selectText(
  page: Page,
  pageNumber: number,
  text: string,
): Promise<void> {
  const span = page
    .locator(`.pdf-page[data-page="${pageNumber}"] .textLayer span`)
    .filter({ hasText: text })
    .first();
  await expect(span).toBeAttached();
  await span.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  });
}
