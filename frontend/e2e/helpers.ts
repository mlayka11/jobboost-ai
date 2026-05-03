import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'
import fs from 'fs'
import os from 'os'
import path from 'path'

const unique = () => `test_${Date.now()}_${Math.random().toString(36).slice(2)}`

export async function registerAndLogin(page: Page): Promise<{ email: string; password: string }> {
  const email = `${unique()}@example.com`
  const password = 'Test1234!'

  await page.goto('/register')
  await page.getByLabel('Full name').fill('E2E User')
  await page.getByLabel('Email').fill(email)
  await page.locator('input[type="password"]').first().fill(password)
  await page.locator('input[type="password"]').nth(1).fill(password)
  await page.locator('button[type="submit"]').click()

  // Register may redirect to login or directly to dashboard
  await page.waitForURL(/\/(login|dashboard)/, { timeout: 10_000 })

  if (page.url().includes('/login')) {
    await page.getByLabel('Email').fill(email)
    await page.locator('input[type="password"]').first().fill(password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  }

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 })
  return { email, password }
}

// Creates a minimal but structurally valid PDF for upload tests.
// The file has no text content; that is intentional — the upload endpoint
// accepts any PDF regardless of readable content.
export function createTestPdf(): string {
  const tmpPath = path.join(os.tmpdir(), `test_cv_${Date.now()}.pdf`)
  const content = [
    '%PDF-1.4',
    '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj',
    '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj',
    '3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj',
    'xref',
    '0 4',
    '0000000000 65535 f ',
    '0000000009 00000 n ',
    '0000000058 00000 n ',
    '0000000115 00000 n ',
    'trailer<</Size 4/Root 1 0 R>>',
    'startxref',
    '190',
    '%%EOF',
  ].join('\n')
  fs.writeFileSync(tmpPath, content)
  return tmpPath
}
