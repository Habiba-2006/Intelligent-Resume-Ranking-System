import { test, expect, type Page } from '@playwright/test';

const COLORS = {
  background: 'rgb(245, 247, 251)',
  surface: 'rgb(255, 255, 255)',
  sidebar: 'rgb(20, 43, 73)',
  primary: 'rgb(50, 106, 176)',
  text: 'rgb(23, 43, 77)',
  border: 'rgb(226, 232, 240)',
  strongBorder: 'rgb(203, 213, 225)',
};

async function openApplication(page: Page) {
  await page.goto('/');
  await expect(page.locator('.app-layout')).toBeVisible();
}

async function navigate(page: Page, name: string) {
  await page.locator('.sidebar-nav')
    .getByRole('button', { name, exact: true })
    .click();

  await expect(page.locator('.topbar h1')).toHaveText(name);
}

async function checkOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));

  expect(
    dimensions.document,
    'Document should not have horizontal overflow'
  ).toBeLessThanOrEqual(dimensions.viewport + 1);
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
        aiModel: 'design-test-model',
        aiError: null,
        timestamp: new Date().toISOString(),
      },
    });
  });
});

test.describe('Global design consistency', () => {

  test('01 - Global brand tokens are available', async ({ page }) => {
    await openApplication(page);

    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);

      return {
        primary: style.getPropertyValue('--brand-primary').trim(),
        background: style.getPropertyValue('--color-background').trim(),
        surface: style.getPropertyValue('--color-surface').trim(),
        radius: style.getPropertyValue('--radius-lg').trim(),
        buttonRadius: style.getPropertyValue('--button-radius').trim(),
      };
    });

    expect(tokens.primary).toBe('#326ab0');
    expect(tokens.background).toBe('#f5f7fb');
    expect(tokens.surface).toBe('#ffffff');
    expect(tokens.radius).toBe('12px');
    expect(tokens.buttonRadius).toBe('8px');
  });

  test('02 - Application background uses shared token', async ({ page }) => {
    await openApplication(page);

    await expect(page.locator('.app-layout'))
      .toHaveCSS('background-color', COLORS.background);
  });

  test('03 - Application typography is consistent', async ({ page }) => {
    await openApplication(page);

    await expect(page.locator('.app-layout'))
      .toHaveCSS('font-family', /Segoe UI/);
  });

  test('04 - Sidebar uses shared brand background', async ({ page }) => {
    await openApplication(page);

    await expect(page.locator('.sidebar'))
      .toHaveCSS('background-color', COLORS.sidebar);
  });

  test('05 - Navigation buttons use standard radius', async ({ page }) => {
    await openApplication(page);

    await expect(page.locator('.nav-item').first())
      .toHaveCSS('border-radius', '8px');
  });

  test('06 - Active navigation uses brand primary', async ({ page }) => {
    await openApplication(page);

    await expect(page.locator('.nav-item.active'))
      .toHaveCSS('background-color', COLORS.primary);
  });

  test('07 - Dashboard workflow cards use shared radius', async ({ page }) => {
    await openApplication(page);

    const cards = page.locator('.step-card');

    await expect(cards).toHaveCount(3);

    for (const card of await cards.all()) {
      await expect(card).toHaveCSS('border-radius', '12px');
    }
  });

  test('08 - System Health uses success colors', async ({ page }) => {
    await openApplication(page);

    const status = page.locator('.system-status');

    await expect(status).toHaveClass(/system-status-healthy/);

    await expect(status)
      .toHaveCSS('background-color', 'rgb(232, 245, 238)');

    await expect(status)
      .toHaveCSS('color', 'rgb(40, 123, 80)');
  });

  test('09 - System Health panel uses standard radius', async ({ page }) => {
    await openApplication(page);

    await page.locator('.system-status').click();

    const panel = page.locator('.system-health-panel');

    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS('border-radius', '16px');

    await page.getByRole('button', {
      name: 'Close system health panel',
    }).click();

    await expect(panel).toBeHidden();
  });

});

test.describe('Recruitment design consistency', () => {

  test.beforeEach(async ({ page }) => {
    await openApplication(page);
    await navigate(page, 'Rank Resumes');
  });

  test('10 - Ranking form sections use consistent surfaces', async ({ page }) => {
    const sections = page.locator('.form-section');

    await expect(sections).toHaveCount(4);

    for (const section of await sections.all()) {
      await expect(section)
        .toHaveCSS('background-color', COLORS.surface);

      await expect(section)
        .toHaveCSS('border-radius', '12px');

      await expect(section)
        .toHaveCSS('border-top-color', COLORS.border);
    }
  });

  test('11 - Job title input uses standard styling', async ({ page }) => {
    const input = page.locator('#job-title');

    await expect(input).toBeVisible();
    await expect(input).toHaveCSS('border-radius', '8px');
    await expect(input).toHaveCSS('font-size', '14px');
    await expect(input).toHaveCSS('color', COLORS.text);
    await expect(input).toHaveCSS('border-top-color', COLORS.strongBorder);
  });

  test('12 - Input focus uses brand primary', async ({ page }) => {
    const input = page.locator('#job-title');

    await input.focus();

    await expect(input)
      .toHaveCSS('border-top-color', COLORS.primary);

    await expect(input).not.toHaveCSS('box-shadow', 'none');
  });

  test('13 - Ranking submit button uses standard radius', async ({ page }) => {
    await expect(page.locator('.submit-ranking'))
      .toHaveCSS('border-radius', '8px');
  });

  test('14 - Processing cards use standard radius', async ({ page }) => {
    const cards = page.locator('.processing-mode-card');

    await expect(cards).toHaveCount(2);

    for (const card of await cards.all()) {
      await expect(card).toHaveCSS('border-radius', '12px');
    }
  });

  test('15 - AI badge preserves purple identity', async ({ page }) => {
    await expect(page.locator('.mode-badge-ai'))
      .toHaveCSS('background-color', 'rgb(238, 231, 252)');

    await expect(page.locator('.mode-badge-ai'))
      .toHaveCSS('color', 'rgb(121, 86, 184)');
  });

  test('16 - Job requirement source cards use standard radius', async ({ page }) => {
    const cards = page.locator('.jd-source-card');

    await expect(cards).toHaveCount(2);

    for (const card of await cards.all()) {
      await expect(card).toHaveCSS('border-radius', '12px');
    }
  });

});

test.describe('Responsive design consistency', () => {

  const viewports = [
    { name: 'Desktop', width: 1440, height: 900 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 390, height: 844 },
  ];

  for (const viewport of viewports) {

    test(`${viewport.name} - Dashboard has no horizontal overflow`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openApplication(page);

      await expect(page.locator('.welcome-banner')).toBeVisible();

      await checkOverflow(page);
    });

    test(`${viewport.name} - Ranking form has no horizontal overflow`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openApplication(page);
      await navigate(page, 'Rank Resumes');

      await expect(page.locator('.ranking-form')).toBeVisible();

      await checkOverflow(page);
    });

    test(`${viewport.name} - DSA Explorer has no horizontal overflow`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openApplication(page);
      await navigate(page, 'DSA Explorer');

      await expect(page.locator('.dsa-explorer')).toBeVisible();
      await expect(page.locator('.dsa-algorithm-grid')).toBeVisible();

      await checkOverflow(page);
    });

  }

});test.describe('Extended page design consistency', () => {

  test('26 - Candidates hero uses standard radius', async ({ page }) => {
    await openApplication(page);
    await navigate(page, 'Candidates');

    await expect(page.locator('.candidates-hero'))
      .toBeVisible();

    await expect(page.locator('.candidates-hero'))
      .toHaveCSS('border-radius', '16px');
  });

  test('27 - Candidate filter panel uses shared styling', async ({ page }) => {
    await openApplication(page);
    await navigate(page, 'Candidates');

    const panel = page.locator('.candidate-filter-panel');

    await expect(panel).toBeVisible();

    await expect(panel)
      .toHaveCSS('background-color', COLORS.surface);

    await expect(panel)
      .toHaveCSS('border-radius', '12px');

    await expect(panel)
      .toHaveCSS('border-top-color', COLORS.border);
  });

  test('28 - Candidate search input uses standard styling', async ({ page }) => {
    await openApplication(page);
    await navigate(page, 'Candidates');

    const input = page.locator('.candidate-search-field input');

    await expect(input).toBeVisible();

    await expect(input)
      .toHaveCSS('border-radius', '8px');

    await expect(input)
      .toHaveCSS('font-size', '14px');

    await input.focus();

    await expect(input)
      .toHaveCSS('border-top-color', COLORS.primary);
  });

  test('29 - Ranking History panel uses shared styling', async ({ page }) => {
    await openApplication(page);
    await navigate(page, 'Ranking History');

    const panel = page.locator('.history-table-section');

    await expect(panel).toBeVisible();

    await expect(panel)
      .toHaveCSS('background-color', COLORS.surface);

    await expect(panel)
      .toHaveCSS('border-radius', '12px');
  });

  test('30 - Ranking History statistics cards are consistent', async ({ page }) => {
    await openApplication(page);
    await navigate(page, 'Ranking History');

    const cards = page.locator('.history-stat-card');

    await expect(cards).toHaveCount(4);

    for (const card of await cards.all()) {

      await expect(card)
        .toHaveCSS('border-radius', '12px');

      await expect(card)
        .toHaveCSS('background-color', COLORS.surface);
    }
  });

  test('31 - DSA metric cards use shared radius', async ({ page }) => {
    await openApplication(page);
    await navigate(page, 'DSA Explorer');

    const metrics = page.locator('.dsa-metric');

    await expect(metrics).toHaveCount(3);

    for (const metric of await metrics.all()) {

      await expect(metric)
        .toHaveCSS('border-radius', '12px');
    }
  });

  test('32 - DSA algorithm selection remains functional', async ({ page }) => {
    await openApplication(page);
    await navigate(page, 'DSA Explorer');

    const cards = page.locator(
      '.dsa-algorithm-grid button[aria-pressed]'
    );

    await expect(cards).toHaveCount(4);

    for (const card of await cards.all()) {

      await card.click();

      await expect(card)
        .toHaveAttribute('aria-pressed', 'true');

      await expect(
        page.locator(
          '.dsa-algorithm-grid button[aria-pressed="true"]'
        )
      ).toHaveCount(1);

      await expect(
        page.locator('.dsa-workspace-title h2')
      ).toBeVisible();
    }
  });

  const viewports = [
    { name: 'Desktop', width: 1440, height: 900 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 390, height: 844 },
  ];

  const pages = [
    { name: 'Candidates', selector: '.candidates-page' },
    { name: 'Ranking History', selector: '.history-page' },
    { name: 'About Project', selector: '.about-page' },
  ];

  for (const viewport of viewports) {

    for (const target of pages) {

      test(`${viewport.name} - ${target.name} has no horizontal overflow`, async ({ page }) => {

        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });

        await openApplication(page);

        await navigate(page, target.name);

        await expect(
          page.locator(target.selector)
        ).toBeVisible();

        await checkOverflow(page);
      });
    }
  }

});
