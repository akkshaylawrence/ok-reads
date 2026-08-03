import { expect, test } from "@playwright/test";

test("landing page presents the product and primary actions", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /quieter place/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /set up your library/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /sign in/i }).first()).toBeVisible();
});

test("landing page has no horizontal overflow", async ({ page }) => {
  await page.goto("/");
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflows).toBe(false);
});
