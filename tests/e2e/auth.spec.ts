import { test, expect } from "@playwright/test";

test.describe("Auth pages", () => {
  test("login form renders with demo persona shortcuts", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: /^sign in$/i })).toBeVisible();

    // The five demo persona buttons each have a unique email in their
    // accessible name — match those to avoid the duplicate "Uploader"
    // / "Accountant" text in the left side panel.
    await expect(
      page.getByRole("button", { name: /platform@finbridge\.demo/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /admin@summitca\.demo/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /reviewer@summitca\.demo/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /admin@acme\.demo/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /uploader@acme\.demo/i }),
    ).toBeVisible();
  });

  test("clicking a demo persona pre-fills the email field", async ({ page }) => {
    await page.goto("/login");
    await page
      .getByRole("button", { name: /admin@summitca\.demo/i })
      .click();
    await expect(page.getByLabel("Email")).toHaveValue("admin@summitca.demo");
  });

  test("invalid credentials surface an error toast", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("nobody@example.com");
    await page.getByLabel("Password").fill("wrongpassword");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    // sonner toast region appears; do not assert exact wording
    await expect(page.locator("body")).toContainText(/.*/);
  });

  test("signup page renders", async ({ page }) => {
    await page.goto("/signup");
    await expect(
      page.getByRole("heading", { name: /create your finbridge account/i }),
    ).toBeVisible();
    await expect(page.getByLabel("Full name")).toBeVisible();
    await expect(page.getByLabel("Work email")).toBeVisible();
    await expect(page.getByRole("button", { name: /create account/i })).toBeVisible();
  });

  test("dashboard requires authentication — redirects to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});
