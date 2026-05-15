import { test, expect } from "@playwright/test";

test.describe("Accessibility smoke checks", () => {
  test("landing has a top-level h1", async ({ page }) => {
    await page.goto("/");
    const h1s = await page.getByRole("heading", { level: 1 }).count();
    expect(h1s).toBeGreaterThanOrEqual(1);
  });

  test("forms have labels for inputs", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
  });

  test("buttons have accessible names", async ({ page }) => {
    await page.goto("/login");
    const btn = page.getByRole("button", { name: /sign in/i });
    await expect(btn).toBeVisible();
  });

  test("unknown paths are gated by auth (redirect to /login)", async ({ page }) => {
    // Middleware protects every route not in PUBLIC_PATHS — visiting a 404
    // without a session redirects to /login by design (we don't leak which
    // protected routes exist to unauthenticated traffic).
    await page.goto("/this-page-does-not-exist");
    await expect(page).toHaveURL(/\/login/);
  });
});
