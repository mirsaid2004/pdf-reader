import { eq } from "drizzle-orm";

import { schema, testDb } from "./support/db";
import { expect, test } from "./support/fixtures";
import { bookShelfNames, seedBook } from "./support/seed";

test("creates, fills, renames and deletes a shelf", async ({ page, book }) => {
  await page.goto("/library");
  const shelves = page.getByRole("navigation", { name: "Shelves" });

  await shelves.getByRole("button", { name: "+ New shelf" }).click();
  await shelves
    .getByRole("textbox", { name: "New shelf name" })
    .fill("Favourites");
  await shelves.getByRole("button", { name: "Create" }).click();
  await expect(
    shelves.getByRole("link", { name: /^Favourites/ }),
  ).toBeVisible();

  // A new shelf opens straight away (empty), so go back to all books and put
  // the book on it from the book's menu.
  await expect(page.getByText("“Favourites” is empty.")).toBeVisible();
  await shelves.getByRole("link", { name: /^All books/ }).click();
  await page.getByRole("button", { name: `Options for ${book.title}` }).click();
  await page.getByRole("menuitemcheckbox", { name: "Favourites" }).click();
  await expect.poll(() => bookShelfNames(book.id)).toEqual(["Favourites"]);
  await page.keyboard.press("Escape");

  await shelves.getByRole("link", { name: /^Favourites/ }).click();
  await expect(page).toHaveURL(/shelf=/);
  await expect(
    page.getByRole("article").filter({ hasText: book.title }),
  ).toBeVisible();

  await shelves.getByRole("button", { name: "Options for Favourites" }).click();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  const rename = shelves.getByRole("textbox", { name: "Rename Favourites" });
  await rename.fill("Top picks");
  await rename.press("Enter");
  await expect(shelves.getByRole("link", { name: /^Top picks/ })).toBeVisible();

  await shelves.getByRole("button", { name: "Options for Top picks" }).click();
  await page.getByRole("menuitem", { name: "Delete…" }).click();
  await shelves.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Shelf deleted")).toBeVisible();
  await expect(shelves.getByRole("link", { name: /^Top picks/ })).toHaveCount(
    0,
  );
  // The book stays in the library.
  await expect(
    page.getByRole("article").filter({ hasText: book.title }),
  ).toBeVisible();
});

test("filters books by title or author", async ({ page, user, book }) => {
  await seedBook(user.id, { title: "Another Volume", author: "Someone Else" });
  await page.goto("/library");
  const cards = page.getByRole("article");
  await expect(cards).toHaveCount(2);

  const search = page.getByRole("searchbox", {
    name: "Search books by title or author",
  });
  await search.fill("another");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("Another Volume");
  await expect(page).toHaveURL(/q=another/);

  await search.fill("test author");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText(book.title);

  await search.fill("");
  await expect(cards).toHaveCount(2);
});

test("deletes a book after confirming", async ({ page, book }) => {
  await page.goto("/library");
  await page.getByRole("button", { name: `Options for ${book.title}` }).click();
  await page.getByRole("menuitem", { name: "Delete…" }).click();

  const dialog = page.getByRole("alertdialog", { name: "Delete this book?" });
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Book deleted")).toBeVisible();
  await expect(
    page.getByRole("article").filter({ hasText: book.title }),
  ).toHaveCount(0);

  const rows = await testDb()
    .select()
    .from(schema.books)
    .where(eq(schema.books.id, book.id));
  expect(rows).toHaveLength(0);
});
