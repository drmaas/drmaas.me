import { expect, test } from "@playwright/test";

test.describe("404 not found page", () => {
  test("bogus URL shows heading and recovery links", async ({ page }) => {
    await page.goto("/this-page-does-not-exist-on-drmaas/", {
      waitUntil: "domcontentloaded",
    });

    await expect(
      page.getByRole("heading", { level: 1, name: "Page not found" }),
    ).toBeVisible();

    const main = page.locator("#main");
    const homeLink = main.getByRole("link", { name: "Home", exact: true });
    await expect(homeLink).toBeVisible();
    await expect(homeLink).toHaveAttribute("href", "/");

    await expect(
      main.getByRole("link", { name: "Explore", exact: true }),
    ).toHaveAttribute("href", "/explore/");

    await expect(
      main.getByRole("link", { name: "Resume", exact: true }),
    ).toHaveAttribute("href", "/resume/");

    await expect(
      main.getByRole("link", { name: "Articles", exact: true }),
    ).toHaveAttribute("href", "/articles/");
  });

  test("recovery links are keyboard focusable", async ({ page }) => {
    await page.goto("/not-a-real-route-issue-114/", {
      waitUntil: "domcontentloaded",
    });

    const homeLink = page
      .locator("#main")
      .getByRole("link", { name: "Home", exact: true });
    await homeLink.focus();
    await expect(homeLink).toBeFocused();
  });
});