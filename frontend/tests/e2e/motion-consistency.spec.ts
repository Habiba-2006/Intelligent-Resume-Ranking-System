import { test, expect, type Page } from '@playwright/test';

const pages = [
  { name: 'Rank Resumes', selector: '.rank-page' },
  { name: 'Candidates', selector: '.candidates-page' },
  { name: 'Ranking History', selector: '.history-page' },
  { name: 'DSA Explorer', selector: '.dsa-explorer' },
  { name: 'About Project', selector: '.about-page' },
];

async function navigate(page: Page, name: string) {
  await page.locator('.sidebar-nav')
    .getByRole('button', { name, exact: true })
    .click();

  await expect(page.locator('.topbar h1'))
    .toHaveText(name);
}

test.beforeEach(async ({ page }) => {
  await page.route('**/health', async route => {
    await route.fulfill({
      status: 200,
      json: {
        status: 'healthy',
        backendConnected: true,
        databaseConnected: true,
        engineExists: true,
        aiIntegrated: true,
        aiReady: true,
        aiServerConnected: true,
        aiModelAvailable: true,
        aiModel: 'motion-test-model',
        aiError: null,
        timestamp: new Date().toISOString(),
      },
    });
  });
});

test.describe('Page entrance animations', () => {

  for (const target of pages) {

    test(`${target.name} uses standard entrance animation`, async ({ page }) => {

      await page.emulateMedia({
        reducedMotion: 'no-preference',
      });

      await page.goto('/');
      await navigate(page, target.name);

      const container = page.locator(target.selector);

      await expect(container).toBeVisible();

      await expect(container)
        .toHaveCSS('animation-name', 'rr-page-enter');

      await expect(container)
        .toHaveCSS('animation-duration', '0.18s');

      await expect(container)
        .toHaveCSS('opacity', '1');
    });

  }

});

test.describe('Reduced motion accessibility', () => {

  for (const target of pages) {

    test(`${target.name} respects reduced motion`, async ({ page }) => {

      await page.emulateMedia({
        reducedMotion: 'reduce',
      });

      await page.goto('/');
      await navigate(page, target.name);

      const container = page.locator(target.selector);

      await expect(container).toBeVisible();

      await expect(container)
        .toHaveCSS('animation-name', 'none');

      await expect(container)
        .toHaveCSS('animation-duration', '0s');

      await expect(container)
        .toHaveCSS('opacity', '1');
    });

  }

  test('Navigation transitions respect reduced motion', async ({ page }) => {

    await page.emulateMedia({
      reducedMotion: 'reduce',
    });

    await page.goto('/');

    await expect(page.locator('.nav-item').first())
      .toHaveCSS('transition-duration', '0s');

  });

  test('System Health panel works with reduced motion', async ({ page }) => {

    await page.emulateMedia({
      reducedMotion: 'reduce',
    });

    await page.goto('/');

    await page.locator('.system-status').click();

    const panel = page.locator('.system-health-panel');

    await expect(panel).toBeVisible();

    await expect(panel)
      .toHaveCSS('animation-duration', '0s');

    await page.getByRole('button', {
      name: 'Close system health panel',
    }).click();

    await expect(panel).toBeHidden();

  });

});

test('Existing System Health animation is preserved', async ({ page }) => {

  await page.emulateMedia({
    reducedMotion: 'no-preference',
  });

  await page.goto('/');

  await page.locator('.system-status').click();

  const panel = page.locator('.system-health-panel');

  await expect(panel).toBeVisible();

  await expect(panel)
    .toHaveCSS('animation-name', 'health-panel-enter');

  await expect(panel)
    .toHaveCSS('animation-duration', '0.18s');

});
