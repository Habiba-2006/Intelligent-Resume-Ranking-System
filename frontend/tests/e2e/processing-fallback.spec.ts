import { Buffer } from 'node:buffer'
import { test, expect, type Page } from '@playwright/test'

import type {
  RankedCandidate,
  RankingResponse,
} from '../../src/pages/ResultsDashboard'

type Mode = 'fast' | 'ai'
type Outcome = 'success' | 'network' | 'invalid' | 'validation'

const headers = {
  'Access-Control-Allow-Origin': '*',
}

function createResponse(
  mode: Mode,
  fallback = 0,
  consistent = true,
  includeMetadata = true
): RankingResponse {
  const candidates: RankedCandidate[] = [100, 75, 50].map(
    (score, index) => ({
      id: index + 1,
      name: `Test Candidate ${index + 1}`,
      rank: index + 1,
      score,
      hasPhoto: false,
      photoUrl: null,

      breakdown: {
        skills: score,
        experience: -1,
        projects: -1,
        education: -1,
        certifications: -1,
        additionalRequirements: -1,
      },

      resumeMetadata: {
        filename: `candidate_${index + 1}.pdf`,
        experienceUnknown: false,
        originalExperience: 3,
        requiresExperienceVerification: false,
        warnings: [],
      },
    })
  )

  const aiProcessed = mode === 'ai' ? 3 - fallback : 0

  const response: RankingResponse = {
    message: 'Ranking completed successfully',
    jobTitle: 'Processing Test',
    uploadedResumes: 3,
    rankingProvisional: false,

    ranking: {
      totalCandidates: 3,
      rankingConsistent: consistent,
      fullRanking: candidates,
      topCandidates: candidates.slice(0, 2),
    },
  }

  if (includeMetadata) {
    response.aiSummary = {
      aiRequested: mode === 'ai',

      processingMode:
        mode === 'fast'
          ? 'rule_based'
          : fallback === 3
            ? 'fallback'
            : fallback > 0
              ? 'mixed'
              : 'hybrid',

      totalResumes: 3,
      aiProcessedResumes: aiProcessed,
      ruleBasedResumes: 3 - aiProcessed,
      fallbackResumes: fallback,
      additionalSkillsDiscovered: 0,
      rejectedAISkills: 0,
      totalAIDurationSeconds: 0,
      models: aiProcessed > 0 ? ['test-model'] : [],
      skillNormalizationApplied: true,
    }
  }

  return response
}

async function prepareForm(
  page: Page,
  mode: Mode = 'fast'
) {
  await page.goto('/')

  await page.getByRole('button', {
    name: 'Rank Resumes',
    exact: true,
  }).first().click()

  await page.locator('#job-title').fill('Processing Test')

  await page.locator('#required-skills').fill(
    'Python, SQL'
  )

  await page.locator('#top-k').fill('2')

  await page.locator('#resume-files').setInputFiles(
    [1, 2, 3].map((id) => ({
      name: `candidate_${id}.pdf`,
      mimeType: 'application/pdf',
      buffer: Buffer.from(
        '%PDF-1.4\nSimulated resume\n%%EOF'
      ),
    }))
  )

  if (mode === 'ai') {
    await page.locator('.processing-mode-note')
      .scrollIntoViewIfNeeded()

    await page.getByRole('radio')
      .filter({ hasText: /AI-Assisted/i })
      .count()
      .then(async (count) => {
        if (count > 0) {
          await page.getByRole('radio')
            .filter({ hasText: /AI-Assisted/i })
            .first().click()
        } else {
          await page.getByText(
            'AI-Assisted Mode',
            { exact: true }
          ).first().click()
        }
      })

    await expect(
      page.locator('.processing-mode-note')
    ).toContainText('AI-Assisted Mode selected')
  }
}

async function mockRanking(
  page: Page,
  options: {
    mode?: Mode
    fallback?: number
    consistent?: boolean
    includeMetadata?: boolean
    outcome?: Outcome
    hold?: boolean
  } = {}
) {
  let progressStatus = 404
  let progressValue = 0
  let completedResumes = 0
  let stage = 'preparing'

  let requestCount = 0
  let released = !options.hold

  let releaseRequest: () => void = () => {}

  const gate = new Promise<void>((resolve) => {
    releaseRequest = resolve
  })

  if (released) {
    releaseRequest()
  }

  await page.route(
    '**/ranking-progress/**',
    async (route) => {
      const requestId = new URL(
        route.request().url()
      ).pathname.split('/').pop()

      await route.fulfill({
        status: progressStatus,
        contentType: 'application/json',
        headers,

        body: JSON.stringify({
          requestId,
          status: 'processing',
          stage,
          totalResumes: 3,
          completedResumes,
          currentResume: Math.min(
            completedResumes + 1,
            3
          ),
          progress: progressValue,
        }),
      })
    }
  )

  await page.route(
    '**/rank-uploaded-resumes',
    async (route) => {
      if (route.request().method() !== 'POST') {
        await route.continue()
        return
      }

      requestCount++

      await gate

      if (options.outcome === 'network') {
        await route.abort('failed')
        return
      }

      if (options.outcome === 'invalid') {
        await route.fulfill({
          status: 200,
          headers,
          contentType: 'text/plain',
          body: 'Invalid response',
        })
        return
      }

      if (options.outcome === 'validation') {
        await route.fulfill({
          status: 422,
          headers,
          contentType: 'application/json',
          body: JSON.stringify({
            detail: 'At least one requirement is needed.',
          }),
        })
        return
      }

      await route.fulfill({
        status: 200,
        headers,
        contentType: 'application/json',

        body: JSON.stringify(
          createResponse(
            options.mode ?? 'fast',
            options.fallback ?? 0,
            options.consistent ?? true,
            options.includeMetadata ?? true
          )
        ),
      })
    }
  )

  return {
    release() {
      if (!released) {
        released = true
        releaseRequest()
      }
    },

    setProgress(
      value: number,
      completed: number,
      currentStage = 'analyzing'
    ) {
      progressStatus = 200
      progressValue = value
      completedResumes = completed
      stage = currentStage
    },

    setUnavailable() {
      progressStatus = 503
    },

    getRequestCount() {
      return requestCount
    },
  }
}

async function submit(page: Page) {
  await page.locator('.submit-ranking').click()
}

async function expectResults(page: Page) {
  await expect(
    page.locator('.results-dashboard')
  ).toBeVisible()

  await expect(
    page.locator('.ranking-processing-status')
  ).toHaveCount(0)
}

async function assertNoOverflow(
  page: Page,
  selector: string
) {
  const element = page.locator(selector)

  await expect(element).toBeVisible()

  const dimensions = await element.evaluate((node) => {
    const rect = node.getBoundingClientRect()

    return {
      scrollWidth: node.scrollWidth,
      clientWidth: node.clientWidth,
      left: rect.left,
      right: rect.right,
      viewport: window.innerWidth,
    }
  })

  expect(dimensions.scrollWidth)
    .toBeLessThanOrEqual(dimensions.clientWidth + 1)

  expect(dimensions.left)
    .toBeGreaterThanOrEqual(-1)

  expect(dimensions.right)
    .toBeLessThanOrEqual(dimensions.viewport + 1)
}


// ========================================
// PROCESSING PANEL
// ========================================

test('01 - Fast Mode processing panel', async ({ page }) => {
  const mock = await mockRanking(page, { hold: true })

  try {
    await prepareForm(page)
    await submit(page)

    await expect(
      page.locator('.ranking-processing-status')
    ).toBeVisible()

    await expect(
      page.locator('.ranking-elapsed-row')
    ).toContainText('Fast Mode')

    await expect(
      page.locator('.submit-ranking')
    ).toBeDisabled()

    mock.release()
    await expectResults(page)
  } finally {
    mock.release()
  }
})

test('02 - AI processing panel', async ({ page }) => {
  const mock = await mockRanking(page, {
    mode: 'ai',
    hold: true,
  })

  try {
    await prepareForm(page, 'ai')
    await submit(page)

    await expect(
      page.locator('.ranking-elapsed-row')
    ).toContainText('AI-Assisted Mode')

    await expect(
      page.locator('.ranking-progress-hint')
    ).toContainText('may take longer')

    mock.release()
    await expectResults(page)
  } finally {
    mock.release()
  }
})

test('03 - Elapsed timer advances', async ({ page }) => {
  const mock = await mockRanking(page, { hold: true })

  try {
    await prepareForm(page)
    await submit(page)

    const timer = page.locator(
      '.ranking-elapsed-row span:last-child'
    )

    await expect(timer).toHaveText('Elapsed: 00:00')

    await expect(timer).not.toHaveText(
      'Elapsed: 00:00',
      { timeout: 5000 }
    )

    mock.release()
    await expectResults(page)
  } finally {
    mock.release()
  }
})

test('04 - Timer resets on new submission', async ({ page }) => {
  const mock = await mockRanking(page, { hold: true })

  try {
    await prepareForm(page)
    await submit(page)

    await expect(
      page.locator('.ranking-elapsed-row')
    ).toContainText('00:01')

    mock.release()
    await expectResults(page)

    await page.unroute('**/rank-uploaded-resumes')
    await page.unroute('**/ranking-progress/**')

    const second = await mockRanking(page, {
      hold: true,
    })

    try {
      await submit(page)

      await expect(
        page.locator('.ranking-elapsed-row')
      ).toContainText('00:00')

      second.release()
      await expectResults(page)
    } finally {
      second.release()
    }
  } finally {
    mock.release()
  }
})

test('05 - Unknown initial progress', async ({ page }) => {
  const mock = await mockRanking(page, { hold: true })

  try {
    await prepareForm(page)
    await submit(page)

    await expect(
      page.locator('.ranking-progress-percent')
    ).toHaveText('Preparing...')

    expect(
      await page.locator('.ranking-progress-track')
        .getAttribute('aria-valuenow')
    ).toBeNull()

    mock.release()
    await expectResults(page)
  } finally {
    mock.release()
  }
})

test('06 - Actual progress updates', async ({ page }) => {
  const mock = await mockRanking(page, { hold: true })

  try {
    mock.setProgress(40, 1)

    await prepareForm(page)
    await submit(page)

    await expect(
      page.locator('.ranking-progress-percent')
    ).toHaveText('40%')

    await expect(
      page.locator('.ranking-progress-header')
    ).toContainText('1 of 3 resumes processed')

    await expect(
      page.locator('.ranking-progress-message')
    ).toContainText('Analyzing resume 2 of 3')

    mock.setProgress(90, 3, 'ranking')

    await expect(
      page.locator('.ranking-progress-percent')
    ).toHaveText('90%')

    await expect(
      page.locator('.ranking-progress-header')
    ).toContainText('Finalizing your results')

    mock.release()
    await expectResults(page)
  } finally {
    mock.release()
  }
})

test('07 - Progress unavailable and recovery', async ({ page }) => {
  const mock = await mockRanking(page, { hold: true })

  try {
    mock.setProgress(40, 1)

    await prepareForm(page)
    await submit(page)

    await expect(
      page.locator('.ranking-progress-percent')
    ).toHaveText('40%')

    mock.setUnavailable()

    await expect(
      page.locator('.ranking-progress-message')
    ).toContainText(
      'Waiting for the latest progress update'
    )

    mock.setProgress(70, 2)

    await expect(
      page.locator('.ranking-progress-percent')
    ).toHaveText('70%')

    mock.release()
    await expectResults(page)
  } finally {
    mock.release()
  }
})


// ========================================
// AI FALLBACK NOTIFICATIONS
// ========================================

test('08 - Successful AI without fallback warning', async ({ page }) => {
  await mockRanking(page, { mode: 'ai' })
  await prepareForm(page, 'ai')
  await submit(page)
  await expectResults(page)

  await expect(
    page.locator('.results-fallback-notice')
  ).toHaveCount(0)
})

test('09 - Partial AI fallback', async ({ page }) => {
  await mockRanking(page, {
    mode: 'ai',
    fallback: 1,
  })

  await prepareForm(page, 'ai')
  await submit(page)
  await expectResults(page)

  const warning = page.locator('.results-fallback-notice')

  await expect(warning).toContainText(
    'Partial AI Processing'
  )

  await expect(warning).toContainText(
    '2 of 3 resumes were analyzed with AI assistance'
  )

  await expect(warning).toContainText(
    '1 used standard extraction instead'
  )
})

test('10 - Complete AI fallback', async ({ page }) => {
  await mockRanking(page, {
    mode: 'ai',
    fallback: 3,
  })

  await prepareForm(page, 'ai')
  await submit(page)
  await expectResults(page)

  const warning = page.locator('.results-fallback-notice')

  await expect(warning).toContainText(
    'Standard Extraction Used'
  )

  await expect(warning).toContainText(
    'All 3 resumes were processed using standard extraction'
  )
})

test('11 - Fast Mode without fallback warning', async ({ page }) => {
  await mockRanking(page)
  await prepareForm(page)
  await submit(page)
  await expectResults(page)

  await expect(
    page.locator('.results-fallback-notice')
  ).toHaveCount(0)
})

test('12 - Missing AI metadata compatibility', async ({ page }) => {
  await mockRanking(page, {
    includeMetadata: false,
  })

  await prepareForm(page)
  await submit(page)
  await expectResults(page)

  await expect(
    page.locator('.results-fallback-notice')
  ).toHaveCount(0)
})

test('13 - Ranking scores preserved after fallback', async ({ page }) => {
  await mockRanking(page, {
    mode: 'ai',
    fallback: 3,
  })

  await prepareForm(page, 'ai')
  await submit(page)
  await expectResults(page)

  const scores = page.locator('.ranking-score')

  await expect(scores).toHaveCount(3)

  await expect(scores.nth(0)).toContainText('100.0%')
  await expect(scores.nth(1)).toContainText('75.0%')
  await expect(scores.nth(2)).toContainText('50.0%')
})

test('14 - Inconsistent ranking notification', async ({ page }) => {
  await mockRanking(page, {
    mode: 'ai',
    fallback: 3,
    consistent: false,
  })

  await prepareForm(page, 'ai')
  await submit(page)
  await expectResults(page)

  const warning = page.locator('.results-fallback-notice')

  await expect(warning).toContainText(
    'Ranking results require additional review'
  )

  await expect(warning).not.toContainText(
    'Ranking completed successfully'
  )
})


// ========================================
// RESPONSIVE LAYOUT
// ========================================

test('15 - Mobile processing panel', async ({ page }) => {
  await page.setViewportSize({
    width: 390,
    height: 844,
  })

  const mock = await mockRanking(page, { hold: true })

  try {
    await prepareForm(page)
    await submit(page)

    await assertNoOverflow(
      page,
      '.ranking-processing-status'
    )

    await assertNoOverflow(
      page,
      '.ranking-elapsed-row'
    )

    mock.release()
    await expectResults(page)
  } finally {
    mock.release()
  }
})

test('16 - Mobile fallback notification', async ({ page }) => {
  await page.setViewportSize({
    width: 390,
    height: 844,
  })

  await mockRanking(page, {
    mode: 'ai',
    fallback: 3,
  })

  await prepareForm(page, 'ai')
  await submit(page)
  await expectResults(page)

  await assertNoOverflow(
    page,
    '.results-fallback-notice'
  )
})


// ========================================
// ERROR HANDLING
// ========================================

test('17 - Network error and form recovery', async ({ page }) => {
  const mock = await mockRanking(page, {
    outcome: 'network',
  })

  await prepareForm(page)
  await submit(page)

  await expect(
    page.locator('.error-alert')
  ).toContainText('The connection was interrupted')

  await expect(
    page.locator('.error-alert')
  ).toContainText('Ranking History')

  await expect(
    page.locator('.submit-ranking')
  ).toBeEnabled()

  await expect(
    page.locator('.ranking-processing-status')
  ).toHaveCount(0)

  expect(mock.getRequestCount()).toBe(1)
})

test('18 - Invalid response handling', async ({ page }) => {
  await mockRanking(page, {
    outcome: 'invalid',
  })

  await prepareForm(page)
  await submit(page)

  await expect(
    page.locator('.error-alert')
  ).toContainText(
    'An unexpected response was received'
  )

  await expect(
    page.locator('.submit-ranking')
  ).toBeEnabled()
})

test('19 - Backend validation message preserved', async ({ page }) => {
  await mockRanking(page, {
    outcome: 'validation',
  })

  await prepareForm(page)
  await submit(page)

  await expect(
    page.locator('.error-alert')
  ).toContainText(
    'At least one requirement is needed.'
  )

  await expect(
    page.locator('.submit-ranking')
  ).toBeEnabled()
})


// ========================================
// RECRUITER-FRIENDLY MESSAGES
// ========================================

test('20 - Fast Mode explanation', async ({ page }) => {
  await prepareForm(page)

  await expect(
    page.locator('.processing-mode-note')
  ).toContainText(
    'standard extraction without AI assistance'
  )

  await expect(
    page.locator('.processing-engine-note')
  ).toContainText(
    'same scoring and ranking criteria'
  )
})

test('21 - AI technical model details removed', async ({ page }) => {
  await prepareForm(page, 'ai')

  const availabilityDetails = page.locator('.availability-model')

  await expect(availabilityDetails).toHaveCount(1)

  await expect(availabilityDetails).toHaveText(
    'Rule-based extraction'
  )

  await expect(
    page.getByText(/^Model:/)
  ).toHaveCount(0)

  await expect(
    page.getByText('Model information unavailable', {
      exact: true,
    })
  ).toHaveCount(0)

  const note = page.locator('.processing-mode-note')

  await expect(note).not.toContainText('Start Ollama')
  await expect(note).not.toContainText('AI status:')
  await expect(note).not.toContainText('The backend')
  await expect(note).not.toContainText('Model:')

  await expect(
    page.locator('.processing-engine-note')
  ).not.toContainText('C++')
})
// ========================================
// AI AVAILABILITY STATES
// ========================================

async function mockAIHealth(
  page: Page,
  readiness: boolean | null
) {
  await page.route(
    '**/health',
    async (route) => {

      if (readiness === null) {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          headers,
          body: JSON.stringify({
            detail: 'Simulated health check failure',
          }),
        })

        return
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers,

        body: JSON.stringify({
          status: 'healthy',
          backendConnected: true,
          databaseConnected: true,
          engineExists: true,
          aiIntegrated: true,
          aiReady: readiness,
          aiServerConnected: readiness,
          aiModelAvailable: readiness,
          aiModel: 'private-test-model',

          aiError: readiness
            ? null
            : 'Simulated internal AI connection error',

          timestamp: new Date().toISOString(),
        }),
      })
    }
  )
}


// ========================================
// AI AVAILABLE
// ========================================

test('22 - AI available state', async ({ page }) => {

  await mockAIHealth(page, true)

  await prepareForm(page, 'ai')

  const note = page.locator('.processing-mode-note')

  const online = note.locator('.ai-message-online')

  await expect(online).toBeVisible()

  await expect(online).toContainText(
    'Local AI is ready'
  )

  await expect(online).toContainText(
    'AI-assisted analysis is available'
  )

  await expect(online).toContainText(
    'Standard extraction remains available'
  )

  await expect(note).not.toContainText(
    'private-test-model'
  )

  await expect(
    note.locator('.ai-message-offline')
  ).toHaveCount(0)

  await expect(
    note.locator('.ai-message-unknown')
  ).toHaveCount(0)

  await expect(
    page.locator('.submit-ranking')
  ).toBeEnabled()
})


// ========================================
// AI UNAVAILABLE
// ========================================

test('23 - AI unavailable state', async ({ page }) => {

  await mockAIHealth(page, false)

  await prepareForm(page, 'ai')

  const note = page.locator('.processing-mode-note')

  const offline = note.locator('.ai-message-offline')

  await expect(offline).toBeVisible()

  await expect(offline).toContainText(
    'AI service currently unavailable'
  )

  await expect(offline).toContainText(
    'standard extraction will be used automatically'
  )

  await expect(offline).toContainText(
    'select Fast Mode'
  )

  await expect(note).not.toContainText(
    'Simulated internal AI connection error'
  )

  await expect(note).not.toContainText(
    'private-test-model'
  )

  await expect(note).not.toContainText(
    'Start Ollama'
  )

  await expect(
    note.locator('.ai-message-online')
  ).toHaveCount(0)

  await expect(
    note.locator('.ai-message-unknown')
  ).toHaveCount(0)

  // AI unavailability must not prevent ranking.

  await expect(
    page.locator('.submit-ranking')
  ).toBeEnabled()
})


// ========================================
// AI AVAILABILITY UNKNOWN
// ========================================

test('24 - AI availability unconfirmed state', async ({ page }) => {

  await mockAIHealth(page, null)

  await prepareForm(page, 'ai')

  const note = page.locator('.processing-mode-note')

  const unknown = note.locator('.ai-message-unknown')

  await expect(unknown).toBeVisible()

  await expect(unknown).toContainText(
    'AI availability unconfirmed'
  )

  await expect(unknown).toContainText(
    'AI availability could not be confirmed'
  )

  await expect(unknown).toContainText(
    'Standard extraction will be used'
  )

  await expect(
    note.locator('.ai-message-online')
  ).toHaveCount(0)

  await expect(
    note.locator('.ai-message-offline')
  ).toHaveCount(0)

  await expect(note).not.toContainText(
    'The backend'
  )

  await expect(
    page.locator('.submit-ranking')
  ).toBeEnabled()
})