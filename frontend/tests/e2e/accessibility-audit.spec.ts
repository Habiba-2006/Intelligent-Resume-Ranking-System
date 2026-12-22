import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const pages = [
  'Dashboard',
  'Rank Resumes',
  'Ranking History',
  'Candidates',
  'DSA Explorer',
  'About Project',
];

const auditResults: any[] = [];

async function navigate(page: Page, name: string) {
  await page.locator('.sidebar-nav')
    .getByRole('button', {
      name,
      exact: true,
    })
    .click();

  await expect(
    page.locator('.topbar h1')
  ).toHaveText(name);
}

async function auditPage(
  page: Page,
  pageName: string,
  viewportName: string
) {
  await expect(
    page.locator('[aria-busy="true"]')
  ).toHaveCount(0, {
    timeout: 15000,
  });

  const results = await new AxeBuilder({ page })
    .withTags([
      'wcag2a',
      'wcag2aa',
      'wcag21a',
      'wcag21aa',
      'wcag22aa',
    ])
    .analyze();

  const violations = results.violations.map(rule => ({
    id: rule.id,
    impact: rule.impact,
    description: rule.description,
    help: rule.help,
    helpUrl: rule.helpUrl,
    affectedElements: rule.nodes.length,

    nodes: rule.nodes.map(node => ({
      target: node.target,
      html: node.html,
      failureSummary: node.failureSummary,
    })),
  }));

  const incomplete = results.incomplete.map(rule => ({
    id: rule.id,
    impact: rule.impact,
    description: rule.description,
    help: rule.help,
    helpUrl: rule.helpUrl,
    affectedElements: rule.nodes.length,

    nodes: rule.nodes.map(node => ({
      target: node.target,
      html: node.html,
      failureSummary: node.failureSummary,

      checks: [
        ...node.any,
        ...node.all,
        ...node.none,
      ].map(check => ({
        id: check.id,
        message: check.message,
        data: check.data,
      })),
    })),
  }));

  const report = {
    page: pageName,
    viewport: viewportName,

    passedRules: results.passes.length,
    incompleteRules: incomplete.length,
    violationCount: violations.length,

    affectedElements: violations.reduce(
      (total, rule) =>
        total + rule.affectedElements,
      0
    ),

    violations,
    incomplete,
  };

  auditResults.push(report);

  console.log(`\n${pageName} | ${viewportName}`);

  console.log(
    `Passed rules: ${report.passedRules}`
  );

  console.log(
    `Violations: ${report.violationCount}`
  );

  console.log(
    `Incomplete rules: ${report.incompleteRules}`
  );

  for (const rule of violations) {
    console.log(
      `  VIOLATION: ${rule.id} - ` +
      `${rule.affectedElements} element(s)`
    );
  }

  for (const rule of incomplete) {
    console.log(
      `  REVIEW: ${rule.id} - ` +
      `${rule.affectedElements} element(s)`
    );
  }
}

test.describe.configure({
  mode: 'default',
});

test.beforeEach(async ({ page }) => {
  await page.route('**/health', route =>
    route.fulfill({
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
        aiModel: 'accessibility-test-model',
        aiError: null,
        timestamp: new Date().toISOString(),
      },
    })
  );
});

test.describe('ResumeRank accessibility audit', () => {

  // MAIN PAGE AUDITS

  for (const name of pages) {

    test(`Desktop - ${name}`, async ({ page }) => {
      await page.setViewportSize({
        width: 1440,
        height: 900,
      });

      await page.goto('/');
      await navigate(page, name);

      await auditPage(page, name, 'Desktop');
    });

    test(`Mobile - ${name}`, async ({ page }) => {
      await page.setViewportSize({
        width: 390,
        height: 844,
      });

      await page.goto('/');
      await navigate(page, name);

      await auditPage(page, name, 'Mobile');
    });
  }

  // CONTEXTUAL HELP AND SYSTEM HEALTH

  for (const viewport of [
    {
      name: 'Desktop',
      width: 1440,
      height: 900,
    },
    {
      name: 'Mobile',
      width: 390,
      height: 844,
    },
  ]) {

    test(
      `${viewport.name} - Expanded contextual help`,
      async ({ page }) => {

        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });

        await page.goto('/');
        await navigate(page, 'Rank Resumes');

        const buttons = page.locator(
          '.rr-help-trigger'
        );

        await expect(buttons).toHaveCount(7);

        for (const button of await buttons.all()) {
          await button.click();
        }

        await auditPage(
          page,
          'Rank Resumes - Expanded Help',
          viewport.name
        );
      }
    );

    test(
      `${viewport.name} - Expanded System Health`,
      async ({ page }) => {

        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });

        await page.goto('/');

        await page.locator('.system-status').click();

        await expect(
          page.locator('.system-health-panel')
        ).toBeVisible();

        await auditPage(
          page,
          'System Health Panel',
          viewport.name
        );
      }
    );

    // CANDIDATE PROFILE

    test(
      `${viewport.name} - Candidate profile`,
      async ({ page }) => {

        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });

        await page.goto('/');
        await navigate(page, 'Candidates');

        const profileButton = page.locator(
          '.candidate-view-button'
        ).first();

        await expect(profileButton).toBeVisible({
          timeout: 15000,
        });

        await profileButton.click();

        await expect(
          page.locator('.candidate-profile-hero')
        ).toBeVisible({
          timeout: 15000,
        });

        await auditPage(
          page,
          'Candidate Profile',
          viewport.name
        );
      }
    );

    // SAVED RANKING RESULTS

    test(
      `${viewport.name} - Saved ranking details`,
      async ({ page }) => {

        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });

        await page.goto('/');
        await navigate(page, 'Ranking History');

        const viewButton = page.locator(
          '.history-view-button'
        ).first();

        await expect(viewButton).toBeVisible({
          timeout: 15000,
        });

        await viewButton.click();

        await expect(
          page.getByRole('heading', {
            name: 'Original Job Requirements',
            exact: true,
          })
        ).toBeVisible({
          timeout: 15000,
        });

        await expect(
          page.getByRole('heading', {
            name: 'Complete Candidate Ranking',
            exact: true,
          })
        ).toBeVisible({
          timeout: 15000,
        });

        await auditPage(
          page,
          'Saved Ranking Details',
          viewport.name
        );
      }
    );

    // DELETE CONFIRMATION DIALOG
    // No database records are deleted.

    test(
      `${viewport.name} - Delete confirmation`,
      async ({ page }) => {

        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });

        await page.goto('/');
        await navigate(page, 'Ranking History');

        const deleteButton = page.locator(
          '.history-delete-button'
        ).first();

        await expect(deleteButton).toBeVisible({
          timeout: 15000,
        });

        await deleteButton.click();

        const dialog = page.getByRole('dialog');

        await expect(dialog).toBeVisible();

        await auditPage(
          page,
          'Delete Confirmation Dialog',
          viewport.name
        );

        await page.keyboard.press('Escape');

        await expect(dialog).not.toBeVisible();
      }
    );
  }
});

test.afterAll(() => {

  const summary = {
    auditedStates: auditResults.length,

    totalViolations: auditResults.reduce(
      (total, result) =>
        total + result.violationCount,
      0
    ),

    totalAffectedElements: auditResults.reduce(
      (total, result) =>
        total + result.affectedElements,
      0
    ),

    totalIncompleteRules: auditResults.reduce(
      (total, result) =>
        total + result.incompleteRules,
      0
    ),

    uniqueViolationTypes: [
      ...new Set(
        auditResults.flatMap(result =>
          result.violations.map(
            (rule: any) => rule.id
          )
        )
      ),
    ],

    uniqueIncompleteTypes: [
      ...new Set(
        auditResults.flatMap(result =>
          result.incomplete.map(
            (rule: any) => rule.id
          )
        )
      ),
    ],

    results: auditResults,
  };

  mkdirSync('test-results', {
    recursive: true,
  });

  writeFileSync(
    'test-results/accessibility-audit.json',
    JSON.stringify(summary, null, 2),
    'utf8'
  );

  console.log('\n====================================');
  console.log('EXTENDED ACCESSIBILITY AUDIT');
  console.log('====================================');

  console.log(
    `Audited states: ${summary.auditedStates}`
  );

  console.log(
    `Total violations: ${summary.totalViolations}`
  );

  console.log(
    `Affected elements: ${summary.totalAffectedElements}`
  );

  console.log(
    `Incomplete rules: ${summary.totalIncompleteRules}`
  );

  console.log(
    `Violation types: ` +
    summary.uniqueViolationTypes.join(', ')
  );

  console.log(
    `Incomplete types: ` +
    summary.uniqueIncompleteTypes.join(', ')
  );

  console.log(
    '\nReport: test-results/accessibility-audit.json'
  );
});
