import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/health', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'healthy',
        backendConnected: true,
        databaseConnected: true,
        engineExists: true,
        aiIntegrated: true,
        aiReady: true,
        aiServerConnected: true,
        aiModelAvailable: true,
        aiModel: 'qwen3:1.7b',
        aiError: null,
        timestamp: new Date().toISOString(),
      }),
    })
  })

  await page.goto('/')
})

test('01 - Initial load does not force heading focus', async ({ page }) => {
  await expect(page.locator('.topbar h1')).not.toBeFocused()
})

test('02 - Skip link is the first keyboard target', async ({ page }) => {
  await page.keyboard.press('Tab')

  await expect(
    page.getByRole('link', {
      name: 'Skip to main content',
    })
  ).toBeFocused()
})

test('03 - Skip link moves focus to main content', async ({ page }) => {
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')

  await expect(page.locator('#main-content')).toBeFocused()
})

test('04 - Skip link bypasses sidebar navigation', async ({ page }) => {
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')

  await expect(page.locator('.system-status')).toBeFocused()
})

const pages = [
  'Rank Resumes',
  'Ranking History',
  'Candidates',
  'DSA Explorer',
  'About Project',
]

for (const name of pages) {
  test(`Navigation focuses heading: ${name}`, async ({ page }) => {
    const button = page.locator('.sidebar-nav').getByRole(
      'button',
      { name, exact: true }
    )

    await button.focus()
    await page.keyboard.press('Enter')

    const heading = page.locator('.topbar h1')

    await expect(heading).toHaveText(name)
    await expect(heading).toBeFocused()
    await expect(button).toHaveAttribute('aria-current', 'page')
  })
}

test('10 - Dashboard action focuses Rank Resumes heading', async ({ page }) => {
  await page.getByRole('button', {
    name: 'Start Ranking Resumes',
    exact: true,
  }).click()

  await expect(page.locator('.topbar h1')).toHaveText('Rank Resumes')
  await expect(page.locator('.topbar h1')).toBeFocused()
})

test('11 - Resume input has accessible name', async ({ page }) => {
  await page.locator('.sidebar-nav').getByRole('button', {
    name: 'Rank Resumes',
    exact: true,
  }).click()

  const input = page.locator('#resume-files')

  await expect(input).toHaveAccessibleName('Choose resume files')

  await expect(input).toHaveAccessibleDescription(
    /PDF or DOCX.*Maximum 10 MB each.*Up to 20 resumes/
  )
})

test('12 - System Health closes with Escape and restores focus', async ({ page }) => {
  const trigger = page.locator('.system-status')

  await trigger.focus()
  await page.keyboard.press('Enter')

  await expect(
    page.locator('#system-health-panel')
  ).toBeVisible()

  await page.keyboard.press('Escape')

  await expect(
    page.locator('#system-health-panel')
  ).toHaveCount(0)

  await expect(trigger).toBeFocused()
})

test('13 - System Health close button restores focus', async ({ page }) => {
  const trigger = page.locator('.system-status')

  await trigger.click()

  await page.getByRole('button', {
    name: 'Close system health panel',
  }).click()

  await expect(trigger).toBeFocused()
})

test('14 - Keyboard focus indicator is visible', async ({ page }) => {
  await page.keyboard.press('Tab')

  const skipLink = page.getByRole('link', {
    name: 'Skip to main content',
  })

  await expect(skipLink).toBeFocused()
  await expect(skipLink).toHaveCSS('outline-style', 'solid')
  await expect(skipLink).toHaveCSS('outline-width', '3px')

  const bounds = await skipLink.boundingBox()

  expect(bounds).not.toBeNull()
  expect(bounds!.y).toBeGreaterThanOrEqual(0)
})

test('15 - Mobile skip navigation works', async ({ page }) => {
  await page.setViewportSize({
    width: 390,
    height: 844,
  })

  await page.keyboard.press('Tab')

  await expect(
    page.getByRole('link', {
      name: 'Skip to main content',
    })
  ).toBeFocused()

  await page.keyboard.press('Enter')

  await expect(page.locator('#main-content')).toBeFocused()
})
