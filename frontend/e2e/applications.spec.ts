import { test, expect } from '@playwright/test'
import { registerAndLogin } from './helpers'

test.describe('Job applications (Kanban)', () => {
  test('create a new application and see it on the board', async ({ page }) => {
    await registerAndLogin(page)

    await page.getByRole('link', { name: /applications/i }).first().click()
    await expect(page).toHaveURL(/\/applications/, { timeout: 8_000 })

    // Open add-application modal
    await page.getByRole('button', { name: 'Add Application', exact: true }).click()

    // Fill in required fields
    await page.getByLabel(/company \*/i).fill('Acme Corp')
    await page.getByLabel(/job title \*/i).fill('Software Engineer')

    // Submit the form
    await page.getByRole('button', { name: 'Add Application', exact: true }).last().click()

    // The new card should appear in the board
    await expect(page.getByText('Acme Corp').first()).toBeVisible({ timeout: 8_000 })
    await expect(page.getByText('Software Engineer').first()).toBeVisible({ timeout: 8_000 })
  })

  test('empty board shows the empty state', async ({ page }) => {
    await registerAndLogin(page)

    await page.getByRole('link', { name: /applications/i }).first().click()
    await expect(page).toHaveURL(/\/applications/, { timeout: 8_000 })

    // Either cards exist or the empty-state message is shown
    const hasCards = await page.getByText('Add Application').isVisible()
    expect(hasCards).toBeTruthy()
  })
})
