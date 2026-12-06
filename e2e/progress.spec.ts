import type { Page } from "@playwright/test";

import { expect, openReader, pageField, test } from "./support/fixtures";
import { bookShelfNames, savedPage } from "./support/seed";

/** Resolves when the reader reports `page` to the server. */
function pageSaved(page: Page, bookId: string, pageNumber: number) {
  return page.waitForResponse(
    (response) =>
      response.url().endsWith(`/api/books/${bookId}/reading`) &&
      response.request().method() === "POST" &&
      (response.request().postDataJSON() as { page?: number }).page ===
        pageNumber,
    { timeout: 20_000 },
  );
}

test("reading saves progress, shelves the book and resumes", async ({
  page,
  user,
  book,
}) => {
  await openReader(page, book.id);

  const saved = pageSaved(page, book.id, 4);
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Next page" }).click();
  await expect(pageField(page)).toHaveValue("4");
  expect((await saved).ok()).toBe(true);

  expect(await savedPage(user.id, book.id)).toBe(4);
  expect(await bookShelfNames(book.id)).toEqual(["Reading"]);

  // The library shows the new progress: page 4 of 6 is 60 %.
  await page.getByRole("link", { name: "Back to library" }).click();
  const card = page.getByRole("article").filter({ hasText: book.title });
  await expect(
    card.getByRole("progressbar", { name: "Reading progress" }),
  ).toHaveAttribute("aria-valuenow", "60", { timeout: 15_000 });

  // Opening the book again resumes where we left off.
  await openReader(page, book.id);
  await expect(pageField(page)).toHaveValue("4");
});

test("reaching the last page moves the book to Finished", async ({
  page,
  book,
}) => {
  await openReader(page, book.id);
  const saved = pageSaved(page, book.id, 6);
  // A click first: page changes before any interaction are never saved.
  await page.getByRole("button", { name: "Next page" }).click();
  await page.keyboard.press("End");
  await expect(pageField(page)).toHaveValue("6");
  await saved;
  await expect.poll(() => bookShelfNames(book.id)).toEqual(["Finished"]);
});

test("pages turned before any interaction are not saved", async ({
  page,
  user,
  book,
}) => {
  await openReader(page, book.id, "?page=3");
  await expect(pageField(page)).toHaveValue("3");
  await page.waitForTimeout(4_000); // longer than the 3 s save debounce
  expect(await savedPage(user.id, book.id)).toBeNull();
});
