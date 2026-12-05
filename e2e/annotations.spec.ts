import {
  expect,
  openReader,
  selectText,
  serverActionDone,
  test,
} from "./support/fixtures";
import { SAMPLE_BOOK } from "./support/sample-book";
import { highlightNotes } from "./support/seed";

test("a bookmark persists across reloads", async ({ page, book }) => {
  await openReader(page, book.id);
  const saved = serverActionDone(page);
  await page.getByRole("button", { name: "Bookmark this page" }).click();
  await expect(
    page.getByRole("button", { name: "Remove bookmark from this page" }),
  ).toBeVisible();
  await saved;

  await page.reload();
  await expect(
    page.getByRole("button", { name: "Remove bookmark from this page" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Table of contents" }).click();
  await page.getByRole("tab", { name: "Bookmarks" }).click();
  await expect(
    page.getByRole("button", { name: "Go to page 1" }),
  ).toBeVisible();

  await page.keyboard.press("b");
  await expect(
    page.getByRole("button", { name: "Bookmark this page" }),
  ).toBeVisible();
});

test("a highlight with a note persists and is exported", async ({
  page,
  book,
}) => {
  await openReader(page, book.id);
  await selectText(page, 1, SAMPLE_BOOK.page1Line);

  const bar = page.getByRole("toolbar", { name: "Highlight selected text" });
  await bar.getByRole("button", { name: "Note" }).click();
  const popover = page.getByRole("dialog", { name: "Highlight" });
  await expect(popover).toContainText(SAMPLE_BOOK.page1Line);
  await popover.getByPlaceholder("Add a note…").fill("Remember this line.");
  await popover.getByRole("button", { name: "Done" }).click();
  await expect(popover).toBeHidden();
  // Saved (optimistic UI shows it first), so the reload can't cancel it.
  await expect
    .poll(() => highlightNotes(book.id))
    .toEqual(["Remember this line."]);

  await page.reload();
  await page.getByRole("button", { name: "Table of contents" }).click();
  await page.getByRole("tab", { name: "Highlights" }).click();
  const sidebar = page.getByRole("complementary", {
    name: "Contents and search",
  });
  await expect(sidebar).toContainText(SAMPLE_BOOK.page1Line);
  await expect(sidebar).toContainText("Remember this line.");

  const response = await page.request.get(
    `/api/books/${book.id}/highlights/export`,
  );
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-disposition"]).toContain("attachment");
  const markdown = await response.text();
  expect(markdown).toContain(SAMPLE_BOOK.page1Line);
  expect(markdown).toContain("**Note:** Remember this line.");
});
