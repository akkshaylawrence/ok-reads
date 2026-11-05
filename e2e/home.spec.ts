import { expect, test } from "@playwright/test";
import { e2eUser } from "../playwright.config";

test("landing page presents the product and primary action", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /quieter place/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /open your library/i })).toBeVisible();
});

test("landing page has no horizontal overflow", async ({ page }) => {
  await page.goto("/");
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflows).toBe(false);
});

test("SSO headers sign the reader in", async ({ page }) => {
  await page.goto("/library");
  await expect(page.getByRole("link", { name: "Sign out" })).toHaveAttribute("href", "/outpost.goauthentik.io/sign_out");
  await expect(page.locator("header")).toContainText(e2eUser.name);
});

test("requests without SSO headers get the sign-in page", async ({ browser }) => {
  const context = await browser.newContext({ extraHTTPHeaders: {} });
  const page = await context.newPage();
  const response = await page.goto("/library");
  expect(response?.status()).toBe(401);
  await expect(page.getByRole("heading", { name: "Sign in through salt SSO" })).toBeVisible();
  await context.close();
});
