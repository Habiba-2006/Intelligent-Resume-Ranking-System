import {
  test,
  expect,
} from '@playwright/test'

import type {
  Page,
} from '@playwright/test'

import {
  generateMergeSortTrace,
  DEFAULT_MERGE_CANDIDATES,
} from '../../src/algorithms/mergeSort'

// ==========================================
// REUSABLE HELPERS
// ==========================================

function merge(page: Page) {
  return page.locator('.merge-visualizer')
}

function playback(page: Page) {
  return merge(page).getByRole('region', {
    name: 'Algorithm playback controls',
  })
}

function timeline(page: Page) {
  return playback(page).getByRole('slider', {
    name: 'Algorithm execution step',
  })
}

function scoreInput(page: Page, id: number) {
  return merge(page).getByLabel(
    `Score of candidate ${id}`,
    { exact: true }
  )
}

function nameInput(page: Page, id: number) {
  return merge(page).getByLabel(
    `Name of candidate ${id}`,
    { exact: true }
  )
}

function ranking(page: Page) {
  return merge(page).locator(
    '.merge-ranking-row'
  )
}

function metric(page: Page, label: string) {
  return merge(page)
    .locator('.merge-metric')
    .filter({
      has: page.getByText(label, {
        exact: true,
      }),
    })
    .locator('strong')
}

function addButton(page: Page) {
  return merge(page).getByRole('button', {
    name: /Add Candidate/,
  })
}

async function generate(page: Page) {
  await merge(page).getByRole('button', {
    name: 'Generate Execution',
    exact: true,
  }).click()
}

async function finish(page: Page) {
  await playback(page).getByRole('button', {
    name: 'Finish',
    exact: true,
  }).click()
}

async function restore(page: Page) {
  await merge(page).getByRole('button', {
    name: 'Restore Defaults',
    exact: true,
  }).click()
}

async function removeCandidate(
  page: Page,
  id: number
) {
  await merge(page).getByRole('button', {
    name: `Remove candidate ${id}`,
    exact: true,
  }).click()
}

async function removeAllCandidates(
  page: Page
) {
  const buttons = merge(page).getByRole(
    'button',
    { name: /^Remove candidate \d+$/ }
  )

  while (await buttons.count() > 0) {
    await buttons.first().click()
  }
}

async function expectRanking(
  page: Page,
  names: string[]
) {
  await expect(ranking(page))
    .toHaveCount(names.length)

  await expect(
    ranking(page).locator(
      '.merge-result-name strong'
    )
  ).toHaveText(names)
}

async function selectAlgorithm(
  page: Page,
  name: string
) {
  await page.getByRole('button')
    .filter({
      has: page.getByText(name, {
        exact: true,
      }),
    })
    .first()
    .click()
}

// ==========================================
// REFERENCE EXECUTION TRACE
// ==========================================

const referenceTrace =
  generateMergeSortTrace(
    DEFAULT_MERGE_CANDIDATES
  )

const defaultRanking = [
  'Ahmed',
  'Fatima',
  'Ali',
  'Zain',
  'Ayesha',
  'Hamza',
  'Sara',
]

// ==========================================
// OPEN MERGE SORT BEFORE EACH TEST
// ==========================================

test.beforeEach(async ({ page }) => {
  await page.goto('/')

  await page.getByText(
    'DSA Explorer',
    { exact: true }
  ).first().click()

  await selectAlgorithm(
    page,
    'Merge Sort'
  )

  await expect(merge(page))
    .toBeVisible()
})

// ==========================================
// INITIAL INTERFACE
// ==========================================

test('01 - Default dataset loads correctly', async ({
  page,
}) => {
  await expect(
    merge(page).locator('.merge-input-row')
  ).toHaveCount(7)

  await expect(nameInput(page, 1))
    .toHaveValue('Ayesha')

  await expect(scoreInput(page, 1))
    .toHaveValue('75')

  await expect(nameInput(page, 7))
    .toHaveValue('Zain')

  await expect(scoreInput(page, 7))
    .toHaveValue('85')
})

test('02 - Initial execution state is correct', async ({
  page,
}) => {
  await expect(
    merge(page).getByText(
      'Recursion tree not started',
      { exact: true }
    )
  ).toBeVisible()

  await expect(metric(page, 'Candidates'))
    .toHaveText('7')

  await expect(metric(page, 'Comparisons'))
    .toHaveText('0')

  await expect(metric(page, 'Array Writes'))
    .toHaveText('0')

  await expect(ranking(page))
    .toHaveCount(0)

  await expect(timeline(page))
    .toHaveValue('0')
})

// ==========================================
// RANKING RESULTS
// ==========================================

test('03 - Default complete ranking is correct', async ({
  page,
}) => {
  await finish(page)

  await expectRanking(
    page,
    defaultRanking
  )

  await expect(
    ranking(page).locator(
      '.merge-result-score'
    )
  ).toHaveText([
    '95%',
    '90%',
    '85%',
    '85%',
    '75%',
    '70%',
    '60%',
  ])
})

test('04 - Final operation counters are correct', async ({
  page,
}) => {
  await finish(page)

  await expect(metric(page, 'Comparisons'))
    .toHaveText('14')

  await expect(metric(page, 'Array Writes'))
    .toHaveText('20')

  await expect(metric(page, 'Divisions'))
    .toHaveText('6')

  await expect(metric(page, 'Completed Merges'))
    .toHaveText('6')
})

test('05 - Edited scores change complete ranking', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('100')

  await generate(page)
  await finish(page)

  await expectRanking(page, [
    'Ayesha',
    'Ahmed',
    'Fatima',
    'Ali',
    'Zain',
    'Hamza',
    'Sara',
  ])
})

test('06 - Equal scores use ascending candidate IDs', async ({
  page,
}) => {
  for (let id = 1; id <= 7; id++) {
    await scoreInput(page, id).fill('80')
  }

  await generate(page)
  await finish(page)

  await expectRanking(page, [
    'Ayesha',
    'Ahmed',
    'Sara',
    'Ali',
    'Fatima',
    'Hamza',
    'Zain',
  ])
})

test('07 - Decimal scores are sorted correctly', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('95.25')
  await scoreInput(page, 2).fill('95.50')
  await scoreInput(page, 5).fill('95.10')

  await generate(page)
  await finish(page)

  await expectRanking(page, [
    'Ahmed',
    'Ayesha',
    'Fatima',
    'Ali',
    'Zain',
    'Hamza',
    'Sara',
  ])

  await expect(
    ranking(page)
      .first()
      .locator('.merge-result-score')
  ).toHaveText('95.5%')
})

// ==========================================
// DATASET MANAGEMENT
// ==========================================

test('08 - Candidate names can be edited', async ({
  page,
}) => {
  await nameInput(page, 2).fill(
    'Updated Candidate'
  )

  await generate(page)
  await finish(page)

  await expect(
    ranking(page)
      .first()
      .locator('.merge-result-name strong')
  ).toHaveText('Updated Candidate')
})

test('09 - Candidate addition works', async ({
  page,
}) => {
  await addButton(page).click()

  await expect(
    merge(page).locator('.merge-input-row')
  ).toHaveCount(8)

  await nameInput(page, 8).fill(
    'New Candidate'
  )

  await scoreInput(page, 8).fill('100')

  await generate(page)
  await finish(page)

  await expect(ranking(page))
    .toHaveCount(8)

  await expect(
    ranking(page)
      .first()
      .locator('.merge-result-name strong')
  ).toHaveText('New Candidate')
})

test('10 - Candidate removal works', async ({
  page,
}) => {
  await removeCandidate(page, 2)

  await generate(page)
  await finish(page)

  await expectRanking(page, [
    'Fatima',
    'Ali',
    'Zain',
    'Ayesha',
    'Hamza',
    'Sara',
  ])
})

test('11 - Maximum candidate limit is enforced', async ({
  page,
}) => {
  for (let i = 0; i < 8; i++) {
    await addButton(page).click()
  }

  await expect(
    merge(page).locator('.merge-input-row')
  ).toHaveCount(15)

  await expect(addButton(page))
    .toBeDisabled()

  await generate(page)
  await finish(page)

  await expect(ranking(page))
    .toHaveCount(15)

  await expect(metric(page, 'Divisions'))
    .toHaveText('14')

  await expect(metric(page, 'Completed Merges'))
    .toHaveText('14')
})

test('12 - Restore Defaults resets dataset', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('10')

  await addButton(page).click()

  await restore(page)

  await expect(
    merge(page).locator('.merge-input-row')
  ).toHaveCount(7)

  await expect(scoreInput(page, 1))
    .toHaveValue('75')

  await expect(timeline(page))
    .toHaveValue('0')

  await expect(ranking(page))
    .toHaveCount(0)
})

// ==========================================
// EDGE CASES
// ==========================================

test('13 - Empty dataset works', async ({
  page,
}) => {
  await removeAllCandidates(page)

  await generate(page)
  await finish(page)

  await expect(ranking(page))
    .toHaveCount(0)

  await expect(metric(page, 'Candidates'))
    .toHaveText('0')

  await expect(metric(page, 'Comparisons'))
    .toHaveText('0')

  await expect(metric(page, 'Completed Merges'))
    .toHaveText('0')
})

test('14 - Single candidate works', async ({
  page,
}) => {
  for (let id = 2; id <= 7; id++) {
    await removeCandidate(page, id)
  }

  await generate(page)
  await finish(page)

  await expectRanking(page, ['Ayesha'])

  await expect(metric(page, 'Comparisons'))
    .toHaveText('0')

  await expect(metric(page, 'Array Writes'))
    .toHaveText('0')

  await expect(
    merge(page).locator('.merge-tree-node')
  ).toHaveCount(1)
})

// ==========================================
// INPUT VALIDATION
// ==========================================

test('15 - Negative scores are rejected', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('-10')

  await generate(page)

  await expect(
    merge(page).getByRole('alert')
  ).toBeVisible()
})

test('16 - Scores above 100 are rejected', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('110')

  await generate(page)

  await expect(
    merge(page).getByRole('alert')
  ).toBeVisible()
})

test('17 - Empty scores are rejected', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('')

  await generate(page)

  await expect(
    merge(page).getByRole('alert')
  ).toBeVisible()
})

test('18 - Blank candidate names are rejected', async ({
  page,
}) => {
  await nameInput(page, 1).fill('   ')

  await generate(page)

  await expect(
    merge(page).getByRole('alert')
  ).toBeVisible()
})

test('19 - Correcting invalid input clears errors', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('-10')

  await generate(page)

  await expect(
    merge(page).getByRole('alert')
  ).toBeVisible()

  await scoreInput(page, 1).fill('75')

  await generate(page)

  await expect(
    merge(page).getByRole('alert')
  ).toHaveCount(0)

  await finish(page)

  await expectRanking(
    page,
    defaultRanking
  )
})

// ==========================================
// RECURSION TREE AND ARRAY INTEGRITY
// ==========================================

test('20 - Recursion tree matches execution trace', async ({
  page,
}) => {
  const maximum =
    referenceTrace.steps.length - 1

  const checkpoints = [
    0,
    1,
    Math.floor(maximum / 4),
    Math.floor(maximum / 2),
    Math.floor(maximum * 0.75),
    maximum,
  ]

  for (const index of checkpoints) {
    await timeline(page).fill(
      String(index)
    )

    const expected =
      referenceTrace.steps[index]

    await expect(
      merge(page).locator('.merge-tree-node')
    ).toHaveCount(expected.tree.length)

    await expect(
      merge(page).locator('.merge-tree-active')
    ).toHaveCount(
      expected.activeNodeId === null
        ? 0
        : 1
    )

    await expect(
      metric(page, 'Comparisons')
    ).toHaveText(
      String(expected.counters.comparisons)
    )

    await expect(
      metric(page, 'Array Writes')
    ).toHaveText(
      String(expected.counters.arrayWrites)
    )
  }

  await expect(
    merge(page).locator('.merge-tree-sorted')
  ).toHaveCount(13)
})

test('21 - Main and temporary arrays match execution trace', async ({
  page,
}) => {
  const checkpoints = [
    referenceTrace.steps.findIndex(
      step => step.phase === 'prepare-merge'
    ),

    referenceTrace.steps.findIndex(
      step => step.phase === 'compare'
    ),

    referenceTrace.steps.findIndex(
      step => step.phase === 'write'
    ),

    referenceTrace.steps.findIndex(
      step => step.phase === 'merge-complete'
    ),

    referenceTrace.steps.length - 1,
  ]

  for (const index of checkpoints) {
    expect(index).toBeGreaterThanOrEqual(0)

    await timeline(page).fill(
      String(index)
    )

    const expected =
      referenceTrace.steps[index]

    const mainScores = merge(page)
      .locator(
        '.merge-main-array .merge-array-cell strong'
      )

    const leftScores = merge(page)
      .locator(
        '.merge-temporary-left .merge-array-cell strong'
      )

    const rightScores = merge(page)
      .locator(
        '.merge-temporary-right .merge-array-cell strong'
      )

    await expect(mainScores)
      .toHaveText(
        expected.array.map(
          c => String(c.score)
        )
      )

    await expect(leftScores)
      .toHaveText(
        expected.leftArray.map(
          c => String(c.score)
        )
      )

    await expect(rightScores)
      .toHaveText(
        expected.rightArray.map(
          c => String(c.score)
        )
      )

    const expectedLeftPointer =
      expected.leftArray.length > 0 &&
      expected.leftPointer <
        expected.leftArray.length

    const expectedRightPointer =
      expected.rightArray.length > 0 &&
      expected.rightPointer <
        expected.rightArray.length

    await expect(
      merge(page).locator(
        '.merge-temporary-left .merge-pointer'
      )
    ).toHaveCount(
      expectedLeftPointer ? 1 : 0
    )

    await expect(
      merge(page).locator(
        '.merge-temporary-right .merge-pointer'
      )
    ).toHaveCount(
      expectedRightPointer ? 1 : 0
    )
  }
})

// ==========================================
// PLAYBACK INTEGRATION
// ==========================================

test('22 - Editing dataset pauses and regenerates execution', async ({
  page,
}) => {
  await playback(page).getByRole('button', {
    name: 'Play',
    exact: true,
  }).click()

  await scoreInput(page, 1).fill('100')

  await expect(
    playback(page).getByRole('button', {
      name: 'Play',
      exact: true,
    })
  ).toBeVisible()

  await expect(
    merge(page).locator('.merge-notice')
      .filter({
        hasText: /Dataset changed/i,
      })
  ).toBeVisible()

  await generate(page)

  await expect(timeline(page))
    .toHaveValue('0')

  await finish(page)

  await expect(
    ranking(page)
      .first()
      .locator('.merge-result-name strong')
  ).toHaveText('Ayesha')
})

// ==========================================
// ALGORITHM SWITCHING
// ==========================================

test('23 - Max Heap and Merge Sort switch correctly', async ({
  page,
}) => {
  await finish(page)

  await expect(ranking(page))
    .toHaveCount(7)

  await selectAlgorithm(
    page,
    'Max Heap'
  )

  await expect(
    page.locator('.heap-visualizer')
  ).toBeVisible()

  await expect(merge(page))
    .toHaveCount(0)

  await page.getByRole('region', {
    name: 'Algorithm playback controls',
  }).getByRole('button', {
    name: 'Finish',
    exact: true,
  }).click()

  await expect(
    page.locator('.heap-shortlist-row')
  ).toHaveCount(3)

  await selectAlgorithm(
    page,
    'Merge Sort'
  )

  await expect(merge(page))
    .toBeVisible()

  await expect(
    page.locator('.heap-visualizer')
  ).toHaveCount(0)

  await finish(page)

  await expectRanking(
    page,
    defaultRanking
  )
})

// ==========================================
// RESPONSIVE LAYOUT
// ==========================================

test('24 - Desktop, tablet and mobile have no page overflow', async ({
  page,
}) => {
  // Test the largest supported dataset.

  for (let i = 0; i < 8; i++) {
    await addButton(page).click()
  }

  await generate(page)
  await finish(page)

  const widths = [1351, 796, 390]

  for (const width of widths) {
    await page.setViewportSize({
      width,
      height: 900,
    })

    await expect(merge(page))
      .toBeVisible()

    await expect(ranking(page))
      .toHaveCount(15)

    await expect(
      merge(page).locator('.merge-tree-svg')
    ).toBeVisible()

    const overflow = await page.evaluate(
      () => ({
        viewport:
          document.documentElement.clientWidth,

        content:
          document.documentElement.scrollWidth,
      })
    )

    expect(
      overflow.content,
      `Horizontal overflow at ${width}px`
    ).toBeLessThanOrEqual(
      overflow.viewport + 1
    )
  }
})

// ==========================================
// BROWSER RUNTIME ERRORS
// ==========================================

test('25 - Merge Sort interactions produce no uncaught browser errors', async ({
  page,
}) => {
  const errors: string[] = []

  page.on('pageerror', error => {
    errors.push(error.message)
  })

  await scoreInput(page, 1).fill('100')

  await generate(page)
  await finish(page)
  await restore(page)

  await addButton(page).click()

  await generate(page)
  await finish(page)

  await selectAlgorithm(
    page,
    'Max Heap'
  )

  await selectAlgorithm(
    page,
    'Merge Sort'
  )

  await expect(merge(page))
    .toBeVisible()

  expect(errors).toEqual([])
})