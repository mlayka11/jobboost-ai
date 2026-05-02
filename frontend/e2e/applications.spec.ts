import { test, expect, Page } from "@playwright/test";

const unique = () => `test_${Date.now()}`;

async function registerAndLogin(page: Page): Promise<void> {
  const email = `${unique()}@example.com`;
  const password = "Test1234!";

  await page.goto("/register");
  await page.getByLabel(/full name/i).fill("E2E User");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /sign up|register/i }).click();

  if (page.url().includes("/login")) {
    await page.getByLabel(/email/i).fill(email);
    await page.getByLabel(/password/i).fill(password);
    await page.getByRole("button", { name: /sign in|log in/i }).click();
  }

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });
}

test.describe("Job applications (Kanban)", () => {
  test("create and view a new application", async ({ page }) => {
    await registerAndLogin(page);

    await page.goto("/applications");
    await expect(page).toHaveURL(/\/applications/);

    // Open add application modal/form
    const addButton = page.getByRole("button", { name: /add|new application/i });
    await addButton.click();

    // Fill in the form
    await page.getByLabel(/company/i).fill("Acme Corp");
    await page.getByLabel(/position|job title/i).fill("Software Engineer");

    // Submit
    await page.getByRole("button", { name: /save|add|create/i }).last().click();

    // The new card should appear
    await expect(page.getByText("Acme Corp")).toBeVisible({ timeout: 8_000 });
  });
});
