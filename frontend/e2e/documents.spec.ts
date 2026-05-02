import { test, expect, Page } from "@playwright/test";
import path from "path";
import fs from "fs";
import os from "os";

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

// Create a minimal valid PDF in temp dir for upload tests
function createTestPdf(): string {
  const tmpPath = path.join(os.tmpdir(), `test_cv_${Date.now()}.pdf`);
  // Minimal valid PDF structure
  const pdfContent = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj
xref
0 4
0000000000 65535 f
0000000009 00000 n
0000000058 00000 n
0000000115 00000 n
trailer<</Size 4/Root 1 0 R>>
startxref
190
%%EOF`;
  fs.writeFileSync(tmpPath, pdfContent);
  return tmpPath;
}

test.describe("Document upload", () => {
  test("upload a CV and see it in the list", async ({ page }) => {
    await registerAndLogin(page);
    await page.goto("/documents");

    const pdfPath = createTestPdf();

    try {
      const fileInput = page.locator('input[type="file"]');
      await fileInput.setInputFiles(pdfPath);

      // Wait for upload success indication
      await expect(
        page.getByText(/uploaded|success|cv/i).first()
      ).toBeVisible({ timeout: 15_000 });
    } finally {
      fs.unlinkSync(pdfPath);
    }
  });
});
