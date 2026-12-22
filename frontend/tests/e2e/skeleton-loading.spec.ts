import { test, expect, type Page } from '@playwright/test';

const candidate = {
  id: 1,
  name: 'Ayesha Khan',
  hasPhoto: false,
  photoUrl: null,
  email: null,
  phone: null,
  skills: ['Python', 'SQL'],
  experience: 3,
  education: 'Bachelor',
  rankingCount: 1,
  resumeFilename: 'ayesha.pdf',
  createdAt: '2026-11-20T10:00:00Z',
};

const candidateStats = {
  totalCandidates: 1,
  rankedCandidates: 1,
  rankingSessions: 1,
  knownExperience: 1,
  unknownExperience: 0,
  averageExperience: 3,
};

const candidateProfile = {
  ...candidate,
  projects: ['Inventory Management System'],
  certifications: ['Python Certification'],
  additionalQualifications: [],
  warnings: [],
  experienceSource: 'explicit',
  totalRankings: 1,
  resumes: [],
  rankingHistory: [],
};

const candidateResponse = {
  totalCandidates: 1,
  limit: 9,
  offset: 0,
  candidates: [candidate],
};

const historyResponse = {
  totalSessions: 1,
  limit: 100,
  offset: 0,
  sessions: [
    {
      sessionId: 1,
      jobTitle: 'Python Developer',
      totalCandidates: 1,
      rankingProvisional: false,
      rankingConsistent: true,
      status: 'completed',
      createdAt: '2026-11-20T10:00:00Z',
      highestScore: 100,
      topK: 1,
    },
  ],
};

async function navigate(page: Page, name: string) {
  await page.locator('.sidebar-nav')
    .getByRole('button', { name, exact: true })
    .click();

  await expect(page.locator('.topbar h1'))
    .toHaveText(name);
}

async function holdResponse(
  page: Page,
  pattern: string,
  data: unknown,
  status = 200
) {
  let release!: () => void;

  const gate = new Promise<void>(resolve => {
    release = resolve;
  });

  await page.route(pattern, async route => {
    await gate;

    await route.fulfill({
      status,
      json: data,
    });
  });

  return release;
}

async function mockCandidateStats(page: Page) {
  await page.route('**/candidates/stats', route =>
    route.fulfill({
      status: 200,
      json: candidateStats,
    })
  );
}

async function mockCandidates(page: Page) {
  await page.route('**/candidates?*', route =>
    route.fulfill({
      status: 200,
      json: candidateResponse,
    })
  );
}

async function checkOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));

  expect(dimensions.document)
    .toBeLessThanOrEqual(dimensions.viewport + 1);
}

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
        aiModel: 'skeleton-test-model',
        aiError: null,
        timestamp: new Date().toISOString(),
      },
    })
  );
});

test.describe('Dashboard skeletons', () => {

  test('01 - Six statistic skeletons appear during loading', async ({ page }) => {

    const release = await holdResponse(
      page,
      '**/dashboard-stats',
      { detail: 'Test response' },
      503
    );

    try {
      await page.goto('/');

      await expect(
        page.locator('.rr-skeleton-value')
      ).toHaveCount(6);

      await expect(
        page.locator('.dashboard-overview')
      ).toHaveAttribute('aria-busy', 'true');

    } finally {
      release();
    }
  });

  test('02 - Dashboard skeletons disappear after an error', async ({ page }) => {

    const release = await holdResponse(
      page,
      '**/dashboard-stats',
      { detail: 'Statistics unavailable' },
      503
    );

    try {
      await page.goto('/');

      await expect(
        page.locator('.rr-skeleton-value')
      ).toHaveCount(6);

      release();

      await expect(
        page.locator('.rr-skeleton-value')
      ).toHaveCount(0);

      await expect(
        page.locator('.dashboard-overview')
      ).toHaveAttribute('aria-busy', 'false');

    } finally {
      release();
    }
  });

});

test.describe('Candidate directory skeletons', () => {

  test('03 - Four candidate statistic skeletons appear', async ({ page }) => {

    await mockCandidates(page);

    const release = await holdResponse(
      page,
      '**/candidates/stats',
      candidateStats
    );

    try {
      await page.goto('/');
      await navigate(page, 'Candidates');

      await expect(
        page.locator('.candidate-stats-grid .rr-skeleton-value')
      ).toHaveCount(4);

      release();

      await expect(
        page.locator('.candidate-stats-grid .rr-skeleton-value')
      ).toHaveCount(0);

      await expect(
        page.locator('.candidate-stats-grid')
      ).toHaveAttribute('aria-busy', 'false');

    } finally {
      release();
    }
  });

  test('04 - Six candidate card skeletons appear', async ({ page }) => {

    await mockCandidateStats(page);

    const release = await holdResponse(
      page,
      '**/candidates?*',
      candidateResponse
    );

    try {
      await page.goto('/');
      await navigate(page, 'Candidates');

      await expect(
        page.locator('.candidate-directory .rr-skeleton-card')
      ).toHaveCount(6);

      await expect(
        page.locator('.candidate-directory')
      ).toHaveAttribute('aria-busy', 'true');

      await expect(
        page.locator('.candidate-card')
      ).toHaveCount(0);

    } finally {
      release();
    }
  });

  test('05 - Candidate cards replace skeletons after success', async ({ page }) => {

    await mockCandidateStats(page);

    const release = await holdResponse(
      page,
      '**/candidates?*',
      candidateResponse
    );

    try {
      await page.goto('/');
      await navigate(page, 'Candidates');

      await expect(
        page.locator('.rr-skeleton-card')
      ).toHaveCount(6);

      release();

      await expect(
        page.locator('.rr-skeleton-card')
      ).toHaveCount(0);

      await expect(
        page.locator('.candidate-card')
      ).toHaveCount(1);

      await expect(
        page.locator('.candidate-card h4')
      ).toHaveText('Ayesha Khan');

    } finally {
      release();
    }
  });

  test('06 - Empty candidate response removes skeletons', async ({ page }) => {

    await mockCandidateStats(page);

    const release = await holdResponse(
      page,
      '**/candidates?*',
      {
        totalCandidates: 0,
        limit: 9,
        offset: 0,
        candidates: [],
      }
    );

    try {
      await page.goto('/');
      await navigate(page, 'Candidates');

      await expect(
        page.locator('.rr-skeleton-card')
      ).toHaveCount(6);

      release();

      await expect(
        page.locator('.rr-skeleton-card')
      ).toHaveCount(0);

      await expect(
        page.getByText('No candidate records yet', {
          exact: true,
        })
      ).toBeVisible();

    } finally {
      release();
    }
  });

  test('07 - Candidate errors replace skeletons', async ({ page }) => {

    await mockCandidateStats(page);

    const release = await holdResponse(
      page,
      '**/candidates?*',
      { detail: 'Candidate records unavailable' },
      503
    );

    try {
      await page.goto('/');
      await navigate(page, 'Candidates');

      await expect(
        page.locator('.rr-skeleton-card')
      ).toHaveCount(6);

      release();

      await expect(
        page.locator('.rr-skeleton-card')
      ).toHaveCount(0);

      await expect(
        page.getByText('Unable to load candidates', {
          exact: true,
        })
      ).toBeVisible();

    } finally {
      release();
    }
  });

  test('08 - Candidate error recovery works', async ({ page }) => {

    await mockCandidateStats(page);

    let shouldFail = true;

    await page.route('**/candidates?*', route =>
      route.fulfill({
        status: shouldFail ? 503 : 200,
        json: shouldFail
          ? { detail: 'Temporary error' }
          : candidateResponse,
      })
    );

    await page.goto('/');
    await navigate(page, 'Candidates');

    await expect(
      page.getByText('Unable to load candidates', {
        exact: true,
      })
    ).toBeVisible();

    shouldFail = false;

    await page.locator('.candidate-directory')
      .getByRole('button', {
        name: 'Try Again',
        exact: true,
      })
      .click();

    await expect(
      page.locator('.candidate-card')
    ).toHaveCount(1);

    await expect(
      page.locator('.rr-skeleton-card')
    ).toHaveCount(0);
  });

});

test.describe('Candidate profile skeletons', () => {

  test.beforeEach(async ({ page }) => {
    await mockCandidateStats(page);
    await mockCandidates(page);

    await page.goto('/');
    await navigate(page, 'Candidates');
  });

  test('09 - Profile skeleton appears while loading', async ({ page }) => {

    const release = await holdResponse(
      page,
      '**/candidates/1',
      candidateProfile
    );

    try {
      await page.locator('.candidate-view-button').click();

      await expect(
        page.locator('.rr-skeleton-profile')
      ).toBeVisible();

      await expect(
        page.locator('.rr-skeleton-profile .rr-skeleton-card')
      ).toHaveCount(4);

    } finally {
      release();
    }
  });

  test('10 - Profile content replaces skeleton', async ({ page }) => {

    const release = await holdResponse(
      page,
      '**/candidates/1',
      candidateProfile
    );

    try {
      await page.locator('.candidate-view-button').click();

      await expect(
        page.locator('.rr-skeleton-profile')
      ).toBeVisible();

      release();

      await expect(
        page.locator('.rr-skeleton-profile')
      ).toHaveCount(0);

      await expect(
        page.locator('.candidate-profile-hero h2')
      ).toHaveText('Ayesha Khan');

    } finally {
      release();
    }
  });

  test('11 - Profile error removes skeleton', async ({ page }) => {

    const release = await holdResponse(
      page,
      '**/candidates/1',
      { detail: 'Profile unavailable' },
      503
    );

    try {
      await page.locator('.candidate-view-button').click();

      await expect(
        page.locator('.rr-skeleton-profile')
      ).toBeVisible();

      release();

      await expect(
        page.locator('.rr-skeleton-profile')
      ).toHaveCount(0);

      await expect(
        page.getByText('Unable to load profile', {
          exact: true,
        })
      ).toBeVisible();

    } finally {
      release();
    }
  });

  test('12 - Back navigation works during profile loading', async ({ page }) => {

    const release = await holdResponse(
      page,
      '**/candidates/1',
      candidateProfile
    );

    try {
      await page.locator('.candidate-view-button').click();

      await expect(
        page.locator('.rr-skeleton-profile')
      ).toBeVisible();

      await page.locator('.candidate-back-button').click();

      await expect(
        page.locator('.candidate-card')
      ).toHaveCount(1);

      await expect(
        page.locator('.rr-skeleton-profile')
      ).toHaveCount(0);

    } finally {
      release();
    }
  });

});

test.describe('Ranking History skeletons', () => {

  test('13 - Four statistics and five row skeletons appear', async ({ page }) => {

    const release = await holdResponse(
      page,
      '**/ranking-history?*',
      historyResponse
    );

    try {
      await page.goto('/');
      await navigate(page, 'Ranking History');

      await expect(
        page.locator('.history-page .rr-skeleton-value')
      ).toHaveCount(4);

      await expect(
        page.locator('.rr-skeleton-table-row')
      ).toHaveCount(5);

      await expect(
        page.locator('.history-stats-grid')
      ).toHaveAttribute('aria-busy', 'true');

    } finally {
      release();
    }
  });

  test('14 - History records replace skeletons after success', async ({ page }) => {

    const release = await holdResponse(
      page,
      '**/ranking-history?*',
      historyResponse
    );

    try {
      await page.goto('/');
      await navigate(page, 'Ranking History');

      await expect(
        page.locator('.rr-skeleton-table-row')
      ).toHaveCount(5);

      release();

      await expect(
        page.locator('.rr-skeleton-table-row')
      ).toHaveCount(0);

      await expect(
        page.locator('.history-page .rr-skeleton-value')
      ).toHaveCount(0);

      await expect(
        page.getByText('Python Developer', {
          exact: true,
        })
      ).toBeVisible();

    } finally {
      release();
    }
  });

  test('15 - Empty history removes skeletons', async ({ page }) => {

    const release = await holdResponse(
      page,
      '**/ranking-history?*',
      {
        totalSessions: 0,
        limit: 100,
        offset: 0,
        sessions: [],
      }
    );

    try {
      await page.goto('/');
      await navigate(page, 'Ranking History');

      await expect(
        page.locator('.rr-skeleton-table-row')
      ).toHaveCount(5);

      release();

      await expect(
        page.locator('.rr-skeleton-table-row')
      ).toHaveCount(0);

      await expect(
        page.locator('.history-empty')
      ).toBeVisible();

    } finally {
      release();
    }
  });

  test('16 - History error removes skeletons', async ({ page }) => {

    const release = await holdResponse(
      page,
      '**/ranking-history?*',
      { detail: 'History unavailable' },
      503
    );

    try {
      await page.goto('/');
      await navigate(page, 'Ranking History');

      await expect(
        page.locator('.rr-skeleton-table-row')
      ).toHaveCount(5);

      release();

      await expect(
        page.locator('.rr-skeleton-table-row')
      ).toHaveCount(0);

      await expect(
        page.getByRole('button', {
          name: 'Try Again',
          exact: true,
        })
      ).toBeVisible();

    } finally {
      release();
    }
  });

});

test.describe('Skeleton accessibility and motion', () => {

  test('17 - Skeleton cards are decorative', async ({ page }) => {

    await mockCandidateStats(page);

    const release = await holdResponse(
      page,
      '**/candidates?*',
      candidateResponse
    );

    try {
      await page.goto('/');
      await navigate(page, 'Candidates');

      await expect(
        page.locator('.rr-skeleton-grid')
      ).toHaveAttribute('aria-hidden', 'true');

      await expect(
        page.locator('.rr-loading-region')
      ).toHaveAttribute('role', 'status');

      await expect(
        page.locator('.rr-skeleton-grid button')
      ).toHaveCount(0);

    } finally {
      release();
    }
  });

  test('18 - Normal motion uses shimmer animation', async ({ page }) => {

    await page.emulateMedia({
      reducedMotion: 'no-preference',
    });

    await mockCandidateStats(page);

    const release = await holdResponse(
      page,
      '**/candidates?*',
      candidateResponse
    );

    try {
      await page.goto('/');
      await navigate(page, 'Candidates');

      await expect(
        page.locator('.candidate-directory .rr-skeleton').first()
      ).toHaveCSS(
        'animation-name',
        'rr-skeleton-shimmer'
      );

    } finally {
      release();
    }
  });

  test('19 - Reduced motion disables shimmer', async ({ page }) => {

    await page.emulateMedia({
      reducedMotion: 'reduce',
    });

    await mockCandidateStats(page);

    const release = await holdResponse(
      page,
      '**/candidates?*',
      candidateResponse
    );

    try {
      await page.goto('/');
      await navigate(page, 'Candidates');

      await expect(
        page.locator('.candidate-directory .rr-skeleton').first()
      ).toHaveCSS('animation-name', 'none');

    } finally {
      release();
    }
  });

});

test.describe('Responsive skeleton layouts', () => {

  const viewports = [
    { name: 'Desktop', width: 1440, height: 900 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Mobile', width: 390, height: 844 },
  ];

  for (const viewport of viewports) {

    test(`${viewport.name} - Candidate skeletons do not overflow`, async ({ page }) => {

      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      await mockCandidateStats(page);

      const release = await holdResponse(
        page,
        '**/candidates?*',
        candidateResponse
      );

      try {
        await page.goto('/');
        await navigate(page, 'Candidates');

        await expect(
          page.locator('.rr-skeleton-card')
        ).toHaveCount(6);

        await checkOverflow(page);

      } finally {
        release();
      }
    });

    test(`${viewport.name} - History skeletons do not overflow`, async ({ page }) => {

      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      const release = await holdResponse(
        page,
        '**/ranking-history?*',
        historyResponse
      );

      try {
        await page.goto('/');
        await navigate(page, 'Ranking History');

        await expect(
          page.locator('.rr-skeleton-table-row')
        ).toHaveCount(5);

        await checkOverflow(page);

      } finally {
        release();
      }
    });

  }

});