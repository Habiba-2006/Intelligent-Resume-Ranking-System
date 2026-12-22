import { Buffer } from 'node:buffer'
import { test, expect, type Page, type Locator } from '@playwright/test'

import type {
  RankingResponse,
} from '../../src/pages/ResultsDashboard'


// ========================================
// TEST FILENAMES
// ========================================

const LONG_PDF = 'A'.repeat(236) + '.pdf'

const LONG_DOCX = 'B'.repeat(235) + '.docx'

const SPACED_FILENAME =
  'Senior Software Engineer Professional Resume '.repeat(5)
    .trim() + '.pdf'

const UNICODE_FILENAME =
  'محمد_علی_软件工程师_Professional_Resume_'.repeat(4)
    + '.docx'

const INVALID_FILENAME =
  'Unsupported_'.repeat(18) + '.txt'


// ========================================
// HELPER FUNCTIONS
// ========================================

function createFile(name: string) {

  return {
    name,

    mimeType: name.endsWith('.docx')
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : name.endsWith('.pdf')
        ? 'application/pdf'
        : 'text/plain',

    buffer: Buffer.from('Simulated test document'),
  }
}


async function openRankingPage(
  page: Page,
  width = 390,
  height = 844
) {

  await page.setViewportSize({
    width,
    height,
  })

  await page.goto('/')

  await page.getByRole('button', {
    name: 'Rank Resumes',
    exact: true,
  }).first().click()

  await expect(
    page.locator('#resume-files')
  ).toBeAttached()
}


async function assertNoOverflow(
  locator: Locator
) {

  await expect(locator).toBeVisible()

  const dimensions = await locator.evaluate(
    (element) => {

      const rect = element.getBoundingClientRect()

      return {
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        left: rect.left,
        right: rect.right,
        viewportWidth: window.innerWidth,
      }
    }
  )

  expect(dimensions.scrollWidth)
    .toBeLessThanOrEqual(
      dimensions.clientWidth + 1
    )

  expect(dimensions.left)
    .toBeGreaterThanOrEqual(-1)

  expect(dimensions.right)
    .toBeLessThanOrEqual(
      dimensions.viewportWidth + 1
    )
}


async function assertFilenameVisible(
  locator: Locator,
  filename: string
) {

  await expect(locator).toHaveText(filename)

  await assertNoOverflow(locator)

  const styles = await locator.evaluate(
    (element) => {

      const style = getComputedStyle(element)

      return {
        whiteSpace: style.whiteSpace,
        textOverflow: style.textOverflow,
      }
    }
  )

  expect(styles.whiteSpace).not.toBe('nowrap')
  expect(styles.textOverflow).not.toBe('ellipsis')
}


async function selectResume(
  page: Page,
  filename: string
) {

  await page.locator('#resume-files')
    .setInputFiles(createFile(filename))

  const container = page.locator('.selected-files')

  await expect(container).toBeVisible()

  await assertNoOverflow(container)

  await assertFilenameVisible(
    container.locator('li span:first-child').first(),
    filename
  )
}


async function selectJobDescription(
  page: Page,
  filename: string
) {

  // The second source card selects document upload.

  await page.locator('.jd-source-card')
    .nth(1)
    .click()

  await page.locator(
    'input[type="file"]:not(#resume-files)'
  ).setInputFiles(createFile(filename))

  await expect(
    page.locator('.jd-selected-file')
  ).toBeVisible()
}


// ========================================
// TEST 1: DESKTOP
// ========================================

test('long resume filename fits desktop layout', async ({
  page,
}) => {

  await openRankingPage(page, 1351, 900)

  await selectResume(page, LONG_PDF)
})


// ========================================
// TEST 2: TABLET
// ========================================

test('long resume filename fits tablet layout', async ({
  page,
}) => {

  await openRankingPage(page, 796, 1024)

  await selectResume(page, LONG_PDF)
})


// ========================================
// TEST 3: MOBILE
// ========================================

test('long resume filename fits mobile layout', async ({
  page,
}) => {

  await openRankingPage(page)

  await selectResume(page, LONG_PDF)
})


// ========================================
// TEST 4: SPACES
// ========================================

test('filename containing spaces wraps correctly', async ({
  page,
}) => {

  await openRankingPage(page)

  await selectResume(page, SPACED_FILENAME)
})


// ========================================
// TEST 5: UNICODE
// ========================================

test('Unicode DOCX filename remains readable', async ({
  page,
}) => {

  await openRankingPage(page)

  await selectResume(page, UNICODE_FILENAME)
})


// ========================================
// TEST 6: MULTIPLE LONG FILENAMES
// ========================================

test('multiple long filenames remain contained', async ({
  page,
}) => {

  await openRankingPage(page)

  const filenames = [
    LONG_PDF,
    LONG_DOCX,
    SPACED_FILENAME,
    UNICODE_FILENAME,
  ]

  await page.locator('#resume-files')
    .setInputFiles(
      filenames.map(createFile)
    )

  const container = page.locator('.selected-files')

  await expect(
    container.locator('li')
  ).toHaveCount(4)

  await assertNoOverflow(container)

  for (let index = 0; index < filenames.length; index++) {

    const row = container.locator('li').nth(index)

    await assertNoOverflow(row)

    await assertFilenameVisible(
      row.locator('span:first-child'),
      filenames[index]
    )

    await expect(
      row.locator('span:last-child')
    ).toContainText('KB')
  }
})


// ========================================
// TEST 7: VALIDATION ERROR
// ========================================

test('long unsupported filename does not overflow error alert', async ({
  page,
}) => {

  await openRankingPage(page)

  await page.locator('#resume-files')
    .setInputFiles(
      createFile(INVALID_FILENAME)
    )

  const alert = page.locator('.error-alert')

  await expect(alert).toBeVisible()

  await expect(alert).toContainText(
    INVALID_FILENAME
  )

  await expect(alert).toContainText(
    'Only PDF and DOCX are allowed'
  )

  await assertNoOverflow(alert)
})


// ========================================
// TEST 8: SELECTED JD FILENAME
// ========================================

test('long selected job description filename wraps', async ({
  page,
}) => {

  await openRankingPage(page)

  await selectJobDescription(
    page,
    LONG_PDF
  )

  const container = page.locator(
    '.jd-selected-file'
  )

  await assertNoOverflow(container)

  await assertFilenameVisible(
    container.locator('strong'),
    LONG_PDF
  )

  await expect(
    container.getByRole('button', {
      name: 'Remove',
      exact: true,
    })
  ).toBeVisible()
})


// ========================================
// TEST 9: JD PROCESSING FILENAME
// ========================================

test('long JD filename wraps during extraction', async ({
  page,
}) => {

  await openRankingPage(page)

  // Hold the mocked response until the
  // processing panel has been inspected.

  let releaseResponse!: () => void

  const responseGate = new Promise<void>(
    (resolve) => {
      releaseResponse = resolve
    }
  )

  await page.route(
    '**/upload-job-description',
    async (route) => {

      await responseGate

      await route.fulfill({
        status: 400,
        contentType: 'application/json',

        headers: {
          'Access-Control-Allow-Origin': '*',
        },

        body: JSON.stringify({
          detail: 'Simulated extraction completed',
        }),
      })
    }
  )

  try {

    await selectJobDescription(
      page,
      LONG_PDF
    )

    await page.locator('.jd-extract-button')
      .click()

    const panel = page.locator(
      '.jd-processing-panel'
    )

    await expect(panel).toBeVisible()

    await assertNoOverflow(panel)

    await assertNoOverflow(
      panel.locator('.jd-processing-document')
    )

    await assertFilenameVisible(
      panel.locator(
        '.jd-processing-document-info strong'
      ),
      LONG_PDF
    )

    await expect(
      panel.locator('.jd-processing-file-type')
    ).toHaveText('PDF')

  } finally {

    releaseResponse()
  }

  await expect(
    page.locator('.jd-processing-panel')
  ).toHaveCount(0)
})


// ========================================
// MOCK RANKING RESULTS
// ========================================

async function openMockResults(page: Page) {

  await openRankingPage(page)

  const candidate = {
    id: 1,
    name: 'Test Candidate',
    rank: 1,
    score: 100,

    hasPhoto: false,
    photoUrl: null,

    breakdown: {
      skills: 100,
      experience: -1,
      projects: -1,
      education: -1,
      certifications: -1,
      additionalRequirements: -1,
    },

    resumeMetadata: {
      filename: LONG_PDF,
      experienceUnknown: false,
      originalExperience: 3,
      requiresExperienceVerification: false,
      warnings: [],
    },
  }

  const response: RankingResponse = {
    message: 'Ranking completed',
    jobTitle: 'Long Filename Test',
    uploadedResumes: 1,
    rankingProvisional: false,

    ranking: {
      totalCandidates: 1,
      rankingConsistent: true,
      fullRanking: [candidate],
      topCandidates: [candidate],
    },
  }

  await page.route(
    '**/rank-uploaded-resumes',
    async (route) => {

      await route.fulfill({
        status: 200,
        contentType: 'application/json',

        headers: {
          'Access-Control-Allow-Origin': '*',
        },

        body: JSON.stringify(response),
      })
    }
  )

  await page.route(
    '**/ranking-progress/**',
    async (route) => {

      await route.fulfill({
        status: 404,
        contentType: 'application/json',

        headers: {
          'Access-Control-Allow-Origin': '*',
        },

        body: JSON.stringify({
          detail: 'Progress unavailable in test',
        }),
      })
    }
  )

  await page.locator('#job-title')
    .fill('Long Filename Test')

  await page.locator('#required-skills')
    .fill('Python')

  await page.locator('#top-k')
    .fill('1')

  await page.locator('#resume-files')
    .setInputFiles(
      createFile(LONG_PDF)
    )

  await page.locator('.submit-ranking')
    .click()

  await expect(
    page.locator('.results-dashboard')
  ).toBeVisible()
}


// ========================================
// TEST 10: TOP CANDIDATE CARD
// ========================================

test('long filename fits top candidate card', async ({
  page,
}) => {

  await openMockResults(page)

  const card = page.locator(
    '.top-candidate-card'
  )

  await assertNoOverflow(card)

  await assertFilenameVisible(
    card.locator('.candidate-filename'),
    LONG_PDF
  )
})


// ========================================
// TEST 11: COMPLETE RANKING
// ========================================

test('long filename fits complete ranking row', async ({
  page,
}) => {

  await openMockResults(page)

  const row = page.locator(
    '.ranking-item-header'
  )

  await assertNoOverflow(row)

  await assertFilenameVisible(
    row.locator('.ranking-person small').first(),
    LONG_PDF
  )

  await expect(
    row.locator('.ranking-score')
  ).toHaveText('100.0%')

  await row.click()

  await expect(
    page.locator('.candidate-details')
  ).toBeVisible()
})