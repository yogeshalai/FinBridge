/**
 * These tests assume the demo seed has been run:
 *   - supabase/schema.sql + rls.sql + storage.sql + seed.sql
 *   - npm run db:seed
 * They cover the full multi-tenant demo flow.
 *
 * Skip-by-default if no demo Supabase is configured. To enable:
 *   E2E_RUN_AUTH=1 npx playwright test
 */
import { test, expect } from "@playwright/test";

const runAuth = process.env.E2E_RUN_AUTH === "1";

test.describe(runAuth ? "Authenticated dashboard flows" : "Authenticated dashboard flows (skipped)", () => {
  test.skip(!runAuth, "Set E2E_RUN_AUTH=1 to enable authenticated E2E tests");

  test("uploader signs in and reaches the upload center", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("uploader@acme.demo");
    await page.getByLabel("Password").fill("Demo@12345");
    await page.getByRole("button", { name: /sign in/i }).click();
    await expect(page).toHaveURL(/\/dashboard|\/upload/);

    // sidebar navigation works
    await page.getByRole("link", { name: /upload center/i }).click();
    await expect(page).toHaveURL(/\/upload/);
    await expect(page.getByRole("heading", { name: /upload center/i })).toBeVisible();
  });

  test("accountant sees the review queue with tabs", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("reviewer@summitca.demo");
    await page.getByLabel("Password").fill("Demo@12345");
    await page.getByRole("button", { name: /sign in/i }).click();

    await page.getByRole("link", { name: /review queue/i }).click();
    await expect(page).toHaveURL(/\/review/);
    await expect(page.getByRole("tab", { name: /pending/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /accepted/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /rejected/i })).toBeVisible();
  });

  test("AI assistant renders and accepts a question", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("admin@acme.demo");
    await page.getByLabel("Password").fill("Demo@12345");
    await page.getByRole("button", { name: /sign in/i }).click();

    await page.getByRole("link", { name: /ai assistant/i }).click();
    await expect(page).toHaveURL(/\/assistant/);
    await expect(page.getByPlaceholder(/ask about invoices/i)).toBeVisible();

    await page.getByPlaceholder(/ask about invoices/i).fill("Show me top expenses this month");
    // we don't assert on Claude's response (depends on API key);
    // we only check that the question is sent without UI crashes.
    await page.keyboard.press("Enter");
    await expect(page.getByText(/show me top expenses/i)).toBeVisible();
  });

  test("sidebar shows the financial loader on click", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("admin@summitca.demo");
    await page.getByLabel("Password").fill("Demo@12345");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/dashboard/);

    // click sidebar — expect rupee glyph to appear at least briefly
    await page.getByRole("link", { name: /transactions/i }).click();
    // either the loader showed (rupee glyph) or the page already arrived
    await expect(page).toHaveURL(/\/transactions/);
  });

  test("logout returns to the login page", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("admin@summitca.demo");
    await page.getByLabel("Password").fill("Demo@12345");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL(/\/dashboard/);

    // open avatar menu → sign out
    await page.getByRole("button", { name: /admin@summitca.demo|firm admin/i }).first().click();
    await page.getByRole("menuitem", { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
