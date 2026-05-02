import { test, expect } from "@playwright/test";

const unique = () => `test_${Date.now()}`;

test.describe("Authentication flow", () => {
  test("register then login lands on dashboard", async ({ page }) => {
    const email = `${unique()}@example.com`;
    const password = "Test1234!";
    const name = "E2E User";

    // Register
    await page.goto("/register");
    await page.getByLabel(/full name/i).fill(name);
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole("button", { name: /sign up|register/i }).click();

    // After registration, expect redirect to login or dashboard
    await expect(page).toHaveURL(/\/(login|dashboard)/, { timeout: 10_000 });

    // Login if redirected to login
    if (page.url().includes("/login")) {
      await page.getByLabel(/email/i).fill(email);
      await page.getByLabel(/password/i).fill(password);
      await page.getByRole("button", { name: /sign in|log in/i }).click();
    }

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });
  });

  test("wrong password shows error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("nobody@example.com");
    await page.getByLabel(/password/i).fill("wrongpassword");
    await page.getByRole("button", { name: /sign in|log in/i }).click();

    await expect(page.getByText(/invalid|incorrect|unauthorized/i)).toBeVisible({
      timeout: 8_000,
    });
  });

  test("protected route redirects unauthenticated user to login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 });
  });
});
