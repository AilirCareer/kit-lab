import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

export interface LoginOptions {
  page: Page
  serverURL?: string
  user: {
    email?: string
    username?: string
    password: string
  }
}

/**
 * Logs the user into the admin panel via the login page.
 * With loginWithUsername + allowEmailLogin, the identifier field is username
 * and accepts either username or email.
 */
export async function login({
  page,
  serverURL = 'http://localhost:3000',
  user,
}: LoginOptions): Promise<void> {
  await page.goto(`${serverURL}/admin/login`)

  const identifier = user.username || user.email
  if (!identifier) {
    throw new Error('login() requires username or email')
  }

  const usernameField = page.locator('#field-username')
  const emailField = page.locator('#field-email')

  if (await usernameField.count()) {
    await usernameField.fill(identifier)
  } else {
    await emailField.fill(identifier)
  }

  await page.fill('#field-password', user.password)
  await page.click('button[type="submit"]')

  await page.waitForURL(`${serverURL}/admin`)

  const dashboardArtifact = page.locator('span[title="Dashboard"]')
  await expect(dashboardArtifact).toBeVisible()
}
