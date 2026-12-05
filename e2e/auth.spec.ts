import { expect, test } from "./support/fixtures";

test("signed-out visitors are sent to sign in", async ({ page }) => {
  await page.goto("/library");
  await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Flibrary/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("a signed-in user sees their library and can sign out", async ({
  page,
  user,
}) => {
  await page.goto("/library");
  await expect(
    page.getByRole("heading", { name: "Your library" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Open user menu" }).click();
  const menu = page.getByRole("menu");
  await expect(menu).toContainText(user.name);
  await expect(menu).toContainText(user.email);
  await menu.getByRole("menuitem", { name: "Sign out" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.goto("/library");
  await expect(page).toHaveURL(/\/sign-in/);
});
