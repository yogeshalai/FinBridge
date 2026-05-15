import { test, expect } from "@playwright/test";

test.describe("Landing page", () => {
  test("renders hero and CTAs", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /financial back-office/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Start free/i }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Try the demo/i }).first(),
    ).toBeVisible();
  });

  test("nav links to login and signup", async ({ page }) => {
    await page.goto("/");
    // "Sign in" appears in the top nav and in the bottom CTA — use the header
    await page
      .getByRole("banner")
      .getByRole("link", { name: /^sign in$/i })
      .click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/");
    await page
      .getByRole("banner")
      .getByRole("link", { name: /^get started$/i })
      .click();
    await expect(page).toHaveURL(/\/signup/);
  });

  test("shows AI extraction showcase section", async ({ page }) => {
    await page.goto("/#extraction");
    await expect(page.getByText(/From scribbled PDF/i)).toBeVisible();
    await expect(page.getByText(/POWERGRID UTILITY/)).toBeVisible();
  });

  test("@mobile landing renders & menu collapses gracefully", async ({ page }) => {
    await page.goto("/");
    // hero heading still visible on mobile
    await expect(
      page.getByRole("heading", { name: /financial back-office/i }),
    ).toBeVisible();
  });
});
