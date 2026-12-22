import { Buffer } from 'node:buffer'
import { test, expect, type Page } from '@playwright/test'

import type {
  RankedCandidate,
  RankingResponse,
} from '../../src/pages/ResultsDashboard'


// ========================================
// TEST DATA
// ========================================

function createCandidate(
  id: number,
  rank: number,
  score: number
): RankedCandidate {

  return {
    id,
    name: `Test Candidate ${id}`,
    rank,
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
      filename: `candidate_${id}.pdf`,
      experienceUnknown: false,
      originalExperience: 3,
      requiresExperienceVerification: false,
      warnings: [],
    },
  }
}


function createResponse(
  candidates: RankedCandidate[],
  shortlistSize: number,
  consistent = true
): RankingResponse {

  return {
    message: 'Ranking completed successfully',
    jobTitle: 'Tied Ranking Test',
    uploadedResumes: candidates.length,
    rankingProvisional: false,

    ranking: {
      totalCandidates: candidates.length,
      rankingConsistent: consistent,
      fullRanking: candidates,
      topCandidates: candidates.slice(
        0,
        shortlistSize
      ),
    },
  }
}


// ========================================
// BROWSER SETUP
// ========================================

async function openRankingResults(
  page: Page,
  candidates: RankedCandidate[],
  shortlistSize: number,
  consistent = true
) {

  const response = createResponse(
    candidates,
    shortlistSize,
    consistent
  )

  let requestCount = 0

  // Intercept the actual ranking endpoint.

  await page.route(
    '**/rank-uploaded-resumes',
    async (route) => {

      if (route.request().method() !== 'POST') {

        await route.continue()
        return
      }

      requestCount++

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

  // No live ranking progress is needed.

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

  await page.goto('/')

  await page.getByRole('button', {
    name: 'Rank Resumes',
    exact: true,
  }).first().click()

  await page.locator('#job-title').fill(
    'Tied Ranking Test'
  )

  await page.locator('#required-skills').fill(
    'Python, SQL'
  )

  // The real form requires a positive shortlist size.
  // A zero-result shortlist is simulated separately.

  await page.locator('#top-k').fill(
    String(Math.max(1, shortlistSize))
  )

  // Synthetic files are sufficient because the
  // ranking request is intercepted.

  await page.locator('#resume-files').setInputFiles(
    candidates.map((candidate) => ({
      name: `candidate_${candidate.id}.pdf`,
      mimeType: 'application/pdf',
      buffer: Buffer.from(
        '%PDF-1.4\nSimulated resume\n%%EOF'
      ),
    }))
  )

  await page.locator('.submit-ranking').click()

  await expect(
    page.locator('.results-dashboard')
  ).toBeVisible()

  expect(requestCount).toBe(1)
}


function tieNotice(page: Page) {

  return page.getByRole('region', {
    name: 'Understanding tied rankings',
  })
}


function shortlistNotice(page: Page) {

  return page.locator(
    '.results-tie-shortlist'
  )
}


// ========================================
// TEST 1: NO TIED RANKS
// ========================================

test('hides explanation when ranks are unique', async ({
  page,
}) => {

  await openRankingResults(
    page,
    [
      createCandidate(1, 1, 100),
      createCandidate(2, 2, 80),
      createCandidate(3, 3, 60),
    ],
    2
  )

  await expect(
    tieNotice(page)
  ).toHaveCount(0)
})


// ========================================
// TEST 2: TWO TIED CANDIDATES
// ========================================

test('displays explanation for tied candidates', async ({
  page,
}) => {

  await openRankingResults(
    page,
    [
      createCandidate(1, 1, 95),
      createCandidate(2, 1, 95),
      createCandidate(3, 2, 70),
    ],
    2
  )

  await expect(
    tieNotice(page)
  ).toBeVisible()

  await expect(
    tieNotice(page)
  ).toContainText('Rank #1: 2 candidates')

  await expect(
    tieNotice(page)
  ).toContainText('next consecutive rank')
})


// ========================================
// TEST 3: MULTIPLE TIED GROUPS
// ========================================

test('displays all tied rank groups', async ({
  page,
}) => {

  await openRankingResults(
    page,
    [
      createCandidate(1, 1, 100),
      createCandidate(2, 1, 100),
      createCandidate(3, 2, 80),
      createCandidate(4, 2, 80),
      createCandidate(5, 3, 60),
    ],
    4
  )

  await expect(
    tieNotice(page)
  ).toContainText('Rank #1: 2 candidates')

  await expect(
    tieNotice(page)
  ).toContainText('Rank #2: 2 candidates')

  await expect(
    page.locator('.results-tie-rank')
  ).toHaveCount(2)
})


// ========================================
// TEST 4: ALL TIED CANDIDATES SHORTLISTED
// ========================================

test('hides cutoff warning when entire tie is shortlisted', async ({
  page,
}) => {

  await openRankingResults(
    page,
    [
      createCandidate(1, 1, 95),
      createCandidate(2, 1, 95),
      createCandidate(3, 2, 70),
    ],
    2
  )

  await expect(
    tieNotice(page)
  ).toBeVisible()

  await expect(
    shortlistNotice(page)
  ).toHaveCount(0)
})


// ========================================
// TEST 5: PARTIALLY SHORTLISTED TIE
// ========================================

test('explains a tie crossing the shortlist limit', async ({
  page,
}) => {

  await openRankingResults(
    page,
    [
      createCandidate(1, 1, 95),
      createCandidate(2, 1, 95),
      createCandidate(3, 1, 95),
      createCandidate(4, 2, 70),
    ],
    2
  )

  await expect(
    shortlistNotice(page)
  ).toBeVisible()

  await expect(
    shortlistNotice(page)
  ).toContainText(
    '2 of 3 candidates sharing Rank #1 were shortlisted.'
  )

  await expect(
    shortlistNotice(page)
  ).toContainText('candidate ID')

  await expect(
    page.locator('.top-candidate-card')
  ).toHaveCount(2)

  await expect(
    page.locator('.ranking-item')
  ).toHaveCount(4)
})


// ========================================
// TEST 6: ZERO SHORTLISTED CANDIDATES
// ========================================

test('does not show partial-tie warning for empty shortlist', async ({
  page,
}) => {

  await openRankingResults(
    page,
    [
      createCandidate(1, 1, 90),
      createCandidate(2, 1, 90),
    ],
    0
  )

  await expect(
    tieNotice(page)
  ).toBeVisible()

  await expect(
    shortlistNotice(page)
  ).toHaveCount(0)

  await expect(
    page.locator('.top-candidate-card')
  ).toHaveCount(0)
})


// ========================================
// TEST 7: RANKING VERIFICATION FAILURE
// ========================================

test('hides tie explanation when ranking is inconsistent', async ({
  page,
}) => {

  await openRankingResults(
    page,
    [
      createCandidate(1, 1, 95),
      createCandidate(2, 1, 95),
    ],
    1,
    false
  )

  await expect(
    tieNotice(page)
  ).toHaveCount(0)

  await expect(
    shortlistNotice(page)
  ).toHaveCount(0)
})


// ========================================
// TEST 8: ROUNDED SCORE COLLISION
// ========================================

test('does not confuse rounded scores with tied ranks', async ({
  page,
}) => {

  await openRankingResults(
    page,
    [
      createCandidate(1, 1, 90.04),
      createCandidate(2, 2, 90.01),
    ],
    1
  )

  // Both scores display as 90.0%,
  // but the actual ranks are different.

  await expect(
    page.locator('.ranking-item-header').nth(0)
  ).toContainText('90.0%')

  await expect(
    page.locator('.ranking-item-header').nth(1)
  ).toContainText('90.0%')

  await expect(
    tieNotice(page)
  ).toHaveCount(0)
})


// ========================================
// TEST 9: MOBILE RESPONSIVENESS
// ========================================

test('tie explanation fits mobile viewport', async ({
  page,
}) => {

  await page.setViewportSize({
    width: 390,
    height: 844,
  })

  await openRankingResults(
    page,
    [
      createCandidate(1, 1, 95),
      createCandidate(2, 1, 95),
      createCandidate(3, 1, 95),
    ],
    2
  )

  await expect(
    tieNotice(page)
  ).toBeVisible()

  await expect(
    shortlistNotice(page)
  ).toBeVisible()

  const dimensions = await tieNotice(page).evaluate(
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
})


// ========================================
// TEST 10: CANDIDATE EXPANSION
// ========================================

test('preserves candidate expansion and collapse', async ({
  page,
}) => {

  await openRankingResults(
    page,
    [
      createCandidate(1, 1, 95),
      createCandidate(2, 1, 95),
      createCandidate(3, 2, 70),
    ],
    1
  )

  const candidate = page.locator(
    '.ranking-item-header'
  ).first()

  await expect(candidate).toHaveAttribute(
    'aria-expanded',
    'false'
  )

  await candidate.click()

  await expect(candidate).toHaveAttribute(
    'aria-expanded',
    'true'
  )

  await expect(
    page.locator('.candidate-details')
  ).toBeVisible()

  await expect(
    tieNotice(page)
  ).toBeVisible()

  await candidate.click()

  await expect(candidate).toHaveAttribute(
    'aria-expanded',
    'false'
  )

  await expect(
    page.locator('.candidate-details')
  ).toHaveCount(0)

  await expect(
    tieNotice(page)
  ).toBeVisible()
})