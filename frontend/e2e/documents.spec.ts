import { test, expect } from '@playwright/test'
import fs from 'fs'
import { registerAndLogin, createTestPdf } from './helpers'

test.describe('Document upload', () => {
  test('upload a CV and see it appear in the list', async ({ page }) => {
    await registerAndLogin(page)

    await page.getByRole('link', { name: /documents/i }).first().click()
    await expect(page).toHaveURL(/\/documents/, { timeout: 8_000 })

    const pdfPath = createTestPdf()
    try {
      // File inputs in this app are styled/hidden; force is required
      const fileInput = page.locator('input[type="file"]')
      await fileInput.setInputFiles(pdfPath, { force: true })

      // The toast message on success is "Document uploaded"
      await expect(page.getByText('Document uploaded')).toBeVisible({ timeout: 15_000 })

      // The filename should appear in the document list
      const filename = pdfPath.split('/').pop()!
      await expect(page.getByText(filename)).toBeVisible({ timeout: 5_000 })
    } finally {
      fs.unlinkSync(pdfPath)
    }
  })

  test('documents page is accessible after login', async ({ page }) => {
    await registerAndLogin(page)

    await page.getByRole('link', { name: /documents/i }).first().click()
    await expect(page).toHaveURL(/\/documents/, { timeout: 8_000 })

    // Upload zone or document list should be present
    await expect(page.locator('input[type="file"]')).toBeAttached()
  })
})
