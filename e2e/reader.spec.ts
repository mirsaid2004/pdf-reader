import { expect, openReader, pageField, test } from "./support/fixtures";
import { SAMPLE_BOOK } from "./support/sample-book";

test("renders the book and moves between pages", async ({ page, book }) => {
  await openReader(page, book.id);
  await expect(
    page.getByRole("document", { name: `${book.title}, 6 pages` }),
  ).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  await expect(
    page.locator('.pdf-page[data-page="1"] .textLayer'),
  ).toContainText(SAMPLE_BOOK.page1Line);

  await page.getByRole("button", { name: "Next page" }).click();
  await expect(pageField(page)).toHaveValue("2");

  await pageField(page).fill("6");
  await pageField(page).press("Enter");
  await expect(pageField(page)).toHaveValue("6");
  await expect(page).toHaveURL(/page=6/);
  await expect(page.getByRole("button", { name: "Next page" })).toBeDisabled();
});

test("contents show cleaned titles and jump to a section", async ({
  page,
  book,
}) => {
  await openReader(page, book.id);
  await page.getByRole("button", { name: "Table of contents" }).click();
  const sidebar = page.getByRole("complementary", {
    name: "Contents and search",
  });

  // Stored as "&#160;Introduction"; shown decoded and trimmed.
  await expect(
    sidebar.getByRole("button", { name: /^Introduction\s*1$/ }),
  ).toBeVisible();
  await expect(sidebar).not.toContainText("&#160;");

  await sidebar
    .getByRole("button", { name: "Expand Chapter One: Basics" })
    .click();
  await sidebar.getByRole("button", { name: /^Section 1\.2/ }).click();
  await expect(pageField(page)).toHaveValue("4");
});

test("search finds a word and jumps to its page", async ({ page, book }) => {
  await openReader(page, book.id);
  await page.getByRole("button", { name: "Search in book" }).click();
  const input = page.getByRole("searchbox", { name: "Search in this book" });
  await expect(input).toBeFocused();
  await input.fill(SAMPLE_BOOK.uniqueWord);
  await expect(page.getByText("1 match on 1 page")).toBeVisible();
  await input.press("Enter");
  await expect(pageField(page)).toHaveValue(String(SAMPLE_BOOK.uniqueWordPage));
});

test("zoom in, zoom out and fit width", async ({ page, book }) => {
  await openReader(page, book.id);
  const fit = page.getByRole("button", { name: "Fit" });
  await expect(fit).toHaveAttribute("aria-pressed", "true");
  const width = () =>
    page
      .locator('.pdf-page[data-page="1"]')
      .evaluate((el) => el.getBoundingClientRect().width);
  const fitted = await width();

  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(fit).toHaveAttribute("aria-pressed", "false");
  await expect.poll(width).toBeLessThan(fitted);

  await fit.click();
  await expect(fit).toHaveAttribute("aria-pressed", "true");
  await expect.poll(width).toBeCloseTo(fitted, 0);
});
