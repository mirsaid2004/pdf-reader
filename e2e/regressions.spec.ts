import { expect, openReader, test } from "./support/fixtures";
import { SAMPLE_BOOK } from "./support/sample-book";

// With cacheComponents a route left by client navigation is hidden, not unmounted:
// its state stays but effect cleanups run. Coming back must work again.
test("search still works after leaving the reader and coming back", async ({
  page,
  book,
}) => {
  await openReader(page, book.id);
  await page.getByRole("button", { name: "Search in book" }).click();
  const input = page.getByRole("searchbox", { name: "Search in this book" });
  await input.fill(SAMPLE_BOOK.uniqueWord);
  await expect(page.getByText("1 match on 1 page")).toBeVisible();

  await page.getByRole("link", { name: "Back to library" }).click();
  await expect(
    page.getByRole("heading", { name: "Your library" }),
  ).toBeVisible();
  await page.goBack();

  await expect(page.locator(".pdf-page canvas").first()).toBeVisible();
  await expect(page.getByText("Preparing…")).toHaveCount(0, {
    timeout: 15_000,
  });
  await input.fill("");
  await input.fill("sample book");
  await expect(page.getByText(/\d+ match(es)? on \d+ pages?/)).toBeVisible();
});
