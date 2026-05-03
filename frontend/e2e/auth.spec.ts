import { test, expect } from '@playwright/test'
import { registerAndLogin } from './helpers'

test.describe('Authentication flow', () => {
  test('register then login lands on dashboard', async ({ page }) => {
    await registerAndLogin(page)
    await expect(page).toHaveURL(/\/dashboard/)
  })

  test('wrong password shows error message', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('nobody@example.com')
    await page.locator('input[type="password"]').first().fill('WrongPassword1!')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()

    // Toast or inline error — both use the "Invalid email or password" string
    await expect(page.getByText('Invalid email or password')).toBeVisible({ timeout: 8_000 })
  })

  test('unauthenticated user is redirected to login', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 })
  })

  test('unauthenticated user cannot access applications', async ({ page }) => {
    await page.goto('/applications')
    await expect(page).toHaveURL(/\/login/, { timeout: 8_000 })
  })
})
