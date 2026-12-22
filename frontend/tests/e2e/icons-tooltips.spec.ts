import { test, expect, type Page } from '@playwright/test';

const navigationItems = [
  'Dashboard',
  'Rank Resumes',
  'Ranking History',
  'Candidates',
  'DSA Explorer',
  'About Project',
];

const helpFields = [
  'Required Skills',
  'Minimum Experience',
  'Required Education',
  'Preferred Projects',
  'Preferred Certifications',
  'Additional Requirements',
  'Top Candidates',
];

async function navigate(page: Page, name: string) {
  await page.locator('.sidebar-nav')
    .getByRole('button', { name, exact: true })
    .click();

  await expect(page.locator('.topbar h1'))
    .toHaveText(name);
}

function helpButton(page: Page, name: string) {
  return page.getByRole('button', {
    name: `Help: ${name}`,
    exact: true,
  });
}

async function helpContent(page: Page, name: string) {
  const id = await helpButton(page, name)
    .getAttribute('aria-controls');

  expect(id).toBeTruthy();

  return page.locator(`[id="${id}"]`);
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
        aiModel: 'icon-test-model',
        aiError: null,
        timestamp: new Date().toISOString(),
      },
    });
  });

  await page.goto('/');
});

test.describe('Application navigation icons', () => {

  test('01 - All six navigation icons are visible', async ({ page }) => {

    const icons = page.locator(
      '.sidebar-nav .rr-app-icon'
    );

    await expect(icons).toHaveCount(6);

    for (const icon of await icons.all()) {
      await expect(icon).toBeVisible();
    }
  });

  test('02 - Navigation icons are decorative', async ({ page }) => {

    const icons = page.locator(
      '.sidebar-nav .rr-app-icon'
    );

    for (const icon of await icons.all()) {
      await expect(icon)
        .toHaveAttribute('aria-hidden', 'true');

      await expect(icon)
        .toHaveAttribute('focusable', 'false');
    }
  });

  test('03 - Navigation labels remain unchanged', async ({ page }) => {

    for (const name of navigationItems) {
      await expect(
        page.locator('.sidebar-nav')
          .getByRole('button', { name, exact: true })
      ).toBeVisible();
    }
  });

  test('04 - Active page accessibility works', async ({ page }) => {

    for (const name of navigationItems) {
      await navigate(page, name);

      const active = page.locator(
        '.sidebar-nav [aria-current="page"]'
      );

      await expect(active).toHaveCount(1);
      await expect(active).toHaveAccessibleName(name);
    }
  });

  test('05 - Dashboard statistics contain six icons', async ({ page }) => {

    const icons = page.locator(
      '.stat-icon .rr-app-icon'
    );

    await expect(icons).toHaveCount(6);

    for (const icon of await icons.all()) {
      await expect(icon).toBeVisible();
    }
  });

});

test.describe('Contextual field help', () => {

  test.beforeEach(async ({ page }) => {
    await navigate(page, 'Rank Resumes');
  });

  test('06 - All seven help controls exist', async ({ page }) => {

    await expect(
      page.locator('.rr-help-trigger')
    ).toHaveCount(7);

    for (const name of helpFields) {
      await expect(helpButton(page, name))
        .toBeVisible();
    }
  });

  test('07 - Help panels are initially collapsed', async ({ page }) => {

    for (const name of helpFields) {
      await expect(helpButton(page, name))
        .toHaveAttribute('aria-expanded', 'false');

      await expect(await helpContent(page, name))
        .toBeHidden();
    }
  });

  for (const [index, name] of helpFields.entries()) {

    test(`${index + 8} - ${name} help expands and collapses`, async ({ page }) => {

      const button = helpButton(page, name);
      const content = await helpContent(page, name);

      await button.click();

      await expect(button)
        .toHaveAttribute('aria-expanded', 'true');

      await expect(content).toBeVisible();

      expect(
        (await content.innerText()).trim().length
      ).toBeGreaterThan(30);

      await button.click();

      await expect(button)
        .toHaveAttribute('aria-expanded', 'false');

      await expect(content).toBeHidden();
    });
  }

  test('15 - Keyboard Enter opens help', async ({ page }) => {

    const button = helpButton(page, 'Top Candidates');

    await button.focus();
    await page.keyboard.press('Enter');

    await expect(button)
      .toHaveAttribute('aria-expanded', 'true');

    await expect(
      await helpContent(page, 'Top Candidates')
    ).toBeVisible();
  });

  test('16 - Keyboard Space opens help', async ({ page }) => {

    const button = helpButton(page, 'Required Skills');

    await button.focus();
    await page.keyboard.press('Space');

    await expect(button)
      .toHaveAttribute('aria-expanded', 'true');
  });

  test('17 - Escape dismisses help', async ({ page }) => {

    const button = helpButton(page, 'Top Candidates');

    await button.click();
    await button.focus();

    await page.keyboard.press('Escape');

    await expect(button)
      .toHaveAttribute('aria-expanded', 'false');

    await expect(button).toBeFocused();
  });

  test('18 - Help buttons do not submit the form', async ({ page }) => {

    let requests = 0;

    await page.route(
      '**/rank-uploaded-resumes',
      async route => {
        requests++;
        await route.abort();
      }
    );

    for (const name of helpFields) {
      const button = helpButton(page, name);

      await expect(button)
        .toHaveAttribute('type', 'button');

      await button.click();
    }

    expect(requests).toBe(0);

    await expect(
      page.locator('.error-alert')
    ).toHaveCount(0);
  });

  test('19 - Help does not reset form values', async ({ page }) => {

    await page.locator('#job-title')
      .fill('Python Developer');

    await page.locator('#required-skills')
      .fill('Python, SQL');

    await page.locator('#top-k').fill('3');

    for (const name of helpFields) {
      await helpButton(page, name).click();
    }

    await expect(page.locator('#job-title'))
      .toHaveValue('Python Developer');

    await expect(page.locator('#required-skills'))
      .toHaveValue('Python, SQL');

    await expect(page.locator('#top-k'))
      .toHaveValue('3');
  });

  test('20 - Help panel IDs are unique', async ({ page }) => {

    const ids = await page.locator('.rr-help-trigger')
      .evaluateAll(elements =>
        elements.map(element =>
          element.getAttribute('aria-controls')
        )
      );

    expect(ids.length).toBe(7);
    expect(new Set(ids).size).toBe(7);

    for (const id of ids) {
      expect(id).toBeTruthy();

      await expect(
        page.locator(`[id="${id}"]`)
      ).toHaveCount(1);
    }
  });

});

test.describe('Responsive icon and help layouts', () => {

  const viewports = [
    { name: 'Desktop', width: 1440, height: 900 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 390, height: 844 },
  ];

  for (const viewport of viewports) {

    test(`${viewport.name} - Icons and expanded help do not overflow`, async ({ page }) => {

      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      await navigate(page, 'Rank Resumes');

      for (const name of helpFields) {
        await helpButton(page, name).click();

        await expect(
          await helpContent(page, name)
        ).toBeVisible();
      }

      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
      }));

      expect(dimensions.document)
        .toBeLessThanOrEqual(dimensions.viewport + 1);
    });
  }

});