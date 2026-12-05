import { expect, test } from "./support/fixtures";
import { SAMPLE_BOOK, SAMPLE_PDF } from "./support/sample-book";

test("uploads a PDF through the dialog", async ({ page, user }) => {
  void user;
  await page.goto("/library");
  await page.getByRole("button", { name: "Upload PDF" }).click();

  const dialog = page.getByRole("dialog", { name: "Upload a book" });
  await dialog.locator('input[type="file"]').setInputFiles(SAMPLE_PDF);

  // Metadata is read from the PDF in the browser.
  await expect(dialog.getByLabel("Title")).toHaveValue(SAMPLE_BOOK.title);
  await expect(dialog.getByLabel("Author")).toHaveValue(SAMPLE_BOOK.author);
  await expect(dialog).toContainText(`${SAMPLE_BOOK.pageCount} pages`);
  await dialog.getByRole("button", { name: "Upload", exact: true }).click();

  await expect(dialog.getByRole("button", { name: "Done" })).toBeVisible({
    timeout: 30_000,
  });
  await dialog.getByRole("button", { name: "Done" }).click();
  await expect(dialog).toBeHidden();

  const card = page.getByRole("article").filter({ hasText: SAMPLE_BOOK.title });
  await expect(card).toBeVisible();
  await card.getByRole("link").first().click();
  await expect(page.locator(".pdf-page canvas").first()).toBeVisible({
    timeout: 20_000,
  });
});
