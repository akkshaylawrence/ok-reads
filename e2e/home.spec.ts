import { expect, test } from "@playwright/test";
import { e2eUser } from "../playwright.config";

test("anonymous visitors see the landing page with sign-in links to the library", async ({ browser }) => {
  const context = await browser.newContext({ extraHTTPHeaders: {} });
  const page = await context.newPage();
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: /quieter place/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign in", exact: true })).toHaveAttribute("href", "/library");
  await expect(page.getByRole("link", { name: /sign in to your library/i })).toHaveAttribute("href", "/library");
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflows, "landing page has no horizontal overflow").toBe(false);
  await context.close();
});

test("signed-in readers opening the site land in their library", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/library$/);
  await expect(page.locator("header")).toContainText(e2eUser.name);
});

test("a Cloudflare Access token signs the reader in", async ({ page }) => {
  await page.goto("/library");
  await expect(page.getByRole("link", { name: "Sign out" })).toHaveAttribute("href", "/cdn-cgi/access/logout");
  await expect(page.locator("header")).toContainText(e2eUser.name);
});

test("requests without an Access token get the sign-in page", async ({ browser }) => {
  const context = await browser.newContext({ extraHTTPHeaders: {} });
  const page = await context.newPage();
  const response = await page.goto("/library");
  expect(response?.status()).toBe(401);
  await expect(page.getByRole("heading", { name: "Sign in through Cloudflare Access" })).toBeVisible();
  await context.close();
});
