import {
  test,
  expect,
} from '@playwright/test'

import type {
  Page,
} from '@playwright/test'

// ==========================================
// REUSABLE HELPERS
// ==========================================

function heap(page: Page) {
  return page.locator('.heap-visualizer')
}

function playback(page: Page) {
  return page.getByRole('region', {
    name: 'Algorithm playback controls',
  })
}

function timeline(page: Page) {
  return page.getByRole('slider', {
    name: 'Algorithm execution step',
  })
}

function scoreInput(page: Page, id: number) {
  return heap(page).getByLabel(
    `Score of candidate ${id}`,
    { exact: true }
  )
}

function nameInput(page: Page, id: number) {
  return heap(page).getByLabel(
    `Name of candidate ${id}`,
    { exact: true }
  )
}

function topKInput(page: Page) {
  return heap(page).getByLabel(
    'Top K',
    { exact: true }
  )
}

function shortlist(page: Page) {
  return heap(page).locator(
    '.heap-shortlist-row'
  )
}

function metric(page: Page, label: string) {
  return heap(page)
    .locator('.heap-metric')
    .filter({
      has: page.getByText(label, {
        exact: true,
      }),
    })
    .locator('strong')
}

async function generate(page: Page) {
  await heap(page).getByRole('button', {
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
  await heap(page).getByRole('button', {
    name: 'Restore Defaults',
    exact: true,
  }).click()
}

async function removeAllCandidates(
  page: Page
) {
  const buttons = heap(page).getByRole(
    'button',
    { name: /^Remove candidate \d+$/ }
  )

  while (await buttons.count() > 0) {
    await buttons.first().click()
  }
}

async function expectShortlist(
  page: Page,
  names: string[]
) {
  await expect(shortlist(page))
    .toHaveCount(names.length)

  await expect(
    shortlist(page).locator(
      '.heap-result-name strong'
    )
  ).toHaveText(names)
}

// ==========================================
// OPEN MAX HEAP BEFORE EACH TEST
// ==========================================

test.beforeEach(async ({ page }) => {
  await page.goto('/')

  await page.getByText(
    'DSA Explorer',
    { exact: true }
  ).first().click()

  await expect(heap(page)).toBeVisible()
})

// ==========================================
// INITIAL INTERFACE
// ==========================================

test('01 - Default dataset loads correctly', async ({
  page,
}) => {
  await expect(
    heap(page).locator('.heap-input-row')
  ).toHaveCount(7)

  await expect(nameInput(page, 1))
    .toHaveValue('Ayesha')

  await expect(scoreInput(page, 1))
    .toHaveValue('75')

  await expect(topKInput(page))
    .toHaveValue('3')
})

test('02 - Initial execution is empty', async ({
  page,
}) => {
  await expect(
    heap(page).getByText(
      'Empty Max Heap',
      { exact: true }
    )
  ).toBeVisible()

  await expect(metric(page, 'Heap Size'))
    .toHaveText('0')

  await expect(metric(page, 'Insertions'))
    .toHaveText('0')

  await expect(shortlist(page))
    .toHaveCount(0)
})

test('03 - Initial playback controls are correct', async ({
  page,
}) => {
  await expect(
    playback(page).getByRole('button', {
      name: 'Previous',
      exact: true,
    })
  ).toBeDisabled()

  await expect(
    playback(page).getByRole('button', {
      name: 'Next',
      exact: true,
    })
  ).toBeEnabled()

  await expect(timeline(page))
    .toHaveValue('0')
})

// ==========================================
// RANKING RESULTS
// ==========================================

test('04 - Default shortlist is correct', async ({
  page,
}) => {
  await finish(page)

  await expectShortlist(page, [
    'Ahmed',
    'Fatima',
    'Ali',
  ])

  await expect(metric(page, 'Heap Size'))
    .toHaveText('4')

  await expect(metric(page, 'Extractions'))
    .toHaveText('3')

  await expect(metric(page, 'Insertions'))
    .toHaveText('7')
})

test('05 - Edited scores change shortlist', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('100')

  await generate(page)
  await finish(page)

  await expectShortlist(page, [
    'Ayesha',
    'Ahmed',
    'Fatima',
  ])
})

test('06 - Equal scores use ascending IDs', async ({
  page,
}) => {
  for (let id = 1; id <= 7; id++) {
    await scoreInput(page, id).fill('80')
  }

  await generate(page)
  await finish(page)

  await expectShortlist(page, [
    'Ayesha',
    'Ahmed',
    'Sara',
  ])
})

test('07 - Candidate names can be edited', async ({
  page,
}) => {
  await nameInput(page, 2).fill(
    'Updated Candidate'
  )

  await generate(page)
  await finish(page)

  await expectShortlist(page, [
    'Updated Candidate',
    'Fatima',
    'Ali',
  ])
})

// ==========================================
// DATASET MANAGEMENT
// ==========================================

test('08 - Candidate addition works', async ({
  page,
}) => {
  await heap(page).getByRole('button', {
    name: /Add Candidate/,
  }).click()

  await expect(
    heap(page).locator('.heap-input-row')
  ).toHaveCount(8)

  await expect(nameInput(page, 8))
    .toHaveValue('Candidate 8')

  await expect(scoreInput(page, 8))
    .toHaveValue('50')
})

test('09 - Candidate removal works', async ({
  page,
}) => {
  await heap(page).getByRole('button', {
    name: 'Remove candidate 2',
    exact: true,
  }).click()

  await expect(
    heap(page).locator('.heap-input-row')
  ).toHaveCount(6)

  await generate(page)
  await finish(page)

  await expectShortlist(page, [
    'Fatima',
    'Ali',
    'Zain',
  ])
})

test('10 - Maximum candidate limit is enforced', async ({
  page,
}) => {
  const addButton = heap(page).getByRole(
    'button',
    { name: /Add Candidate/ }
  )

  for (let i = 0; i < 8; i++) {
    await addButton.click()
  }

  await expect(
    heap(page).locator('.heap-input-row')
  ).toHaveCount(15)

  await expect(addButton).toBeDisabled()
})

test('11 - Restore Defaults resets dataset', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('10')
  await topKInput(page).fill('5')

  await heap(page).getByRole('button', {
    name: /Add Candidate/,
  }).click()

  await restore(page)

  await expect(
    heap(page).locator('.heap-input-row')
  ).toHaveCount(7)

  await expect(scoreInput(page, 1))
    .toHaveValue('75')

  await expect(topKInput(page))
    .toHaveValue('3')

  await expect(timeline(page))
    .toHaveValue('0')
})

// ==========================================
// TOP K AND EMPTY DATASETS
// ==========================================

test('12 - Top K zero works', async ({
  page,
}) => {
  await topKInput(page).fill('0')

  await generate(page)
  await finish(page)

  await expect(shortlist(page))
    .toHaveCount(0)

  await expect(metric(page, 'Heap Size'))
    .toHaveText('7')
})

test('13 - Oversized Top K selects all candidates', async ({
  page,
}) => {
  await topKInput(page).fill('20')

  await generate(page)
  await finish(page)

  await expect(shortlist(page))
    .toHaveCount(7)

  await expect(metric(page, 'Heap Size'))
    .toHaveText('0')

  await expect(
    heap(page).getByText(
      /Requested Top K is larger/
    )
  ).toBeVisible()
})

test('14 - Empty dataset works', async ({
  page,
}) => {
  await removeAllCandidates(page)

  await generate(page)
  await finish(page)

  await expect(shortlist(page))
    .toHaveCount(0)

  await expect(metric(page, 'Heap Size'))
    .toHaveText('0')

  await expect(
    heap(page).getByText(
      'Empty Max Heap',
      { exact: true }
    )
  ).toBeVisible()
})

test('15 - Single candidate works', async ({
  page,
}) => {
  for (let id = 2; id <= 7; id++) {
    await heap(page).getByRole('button', {
      name: `Remove candidate ${id}`,
      exact: true,
    }).click()
  }

  await generate(page)
  await finish(page)

  await expectShortlist(page, ['Ayesha'])

  await expect(metric(page, 'Heap Size'))
    .toHaveText('0')
})

// ==========================================
// INPUT VALIDATION
// ==========================================

test('16 - Negative score is rejected', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('-10')

  await generate(page)

  await expect(
    heap(page).getByRole('alert')
  ).toBeVisible()
})

test('17 - Score above 100 is rejected', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('110')

  await generate(page)

  await expect(
    heap(page).getByRole('alert')
  ).toBeVisible()
})

test('18 - Empty score is rejected', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('')

  await generate(page)

  await expect(
    heap(page).getByRole('alert')
  ).toContainText('Enter a score')
})

test('19 - Empty candidate name is rejected', async ({
  page,
}) => {
  await nameInput(page, 1).fill('')

  await generate(page)

  await expect(
    heap(page).getByRole('alert')
  ).toBeVisible()
})

test('20 - Invalid Top K values are rejected', async ({
  page,
}) => {
  for (const value of ['-1', '2.5', '']) {
    await topKInput(page).fill(value)

    await generate(page)

    await expect(
      heap(page).getByRole('alert')
    ).toBeVisible()
  }
})

test('21 - Restore Defaults clears errors', async ({
  page,
}) => {
  await scoreInput(page, 1).fill('-10')

  await generate(page)

  await expect(
    heap(page).getByRole('alert')
  ).toBeVisible()

  await restore(page)

  await expect(
    heap(page).getByRole('alert')
  ).toHaveCount(0)
})

// ==========================================
// PLAYBACK CONTROLS
// ==========================================

test('22 - Next and Previous work', async ({
  page,
}) => {
  await playback(page).getByRole('button', {
    name: 'Next',
    exact: true,
  }).click()

  await expect(timeline(page))
    .toHaveValue('1')

  await playback(page).getByRole('button', {
    name: 'Previous',
    exact: true,
  }).click()

  await expect(timeline(page))
    .toHaveValue('0')
})

test('23 - Finish and Reset work', async ({
  page,
}) => {
  await finish(page)

  const maximum = await timeline(page)
    .getAttribute('max')

  await expect(timeline(page))
    .toHaveValue(maximum!)

  await expect(
    playback(page).getByRole('button', {
      name: 'Next',
      exact: true,
    })
  ).toBeDisabled()

  await playback(page).getByRole('button', {
    name: 'Reset execution',
    exact: true,
  }).click()

  await expect(timeline(page))
    .toHaveValue('0')

  await expect(shortlist(page))
    .toHaveCount(0)
})

test('24 - Play, speed and Pause work', async ({
  page,
}) => {
  await playback(page).getByLabel(
    'Playback speed'
  ).selectOption('3')

  await playback(page).getByRole('button', {
    name: 'Play',
    exact: true,
  }).click()

  await expect.poll(async () => {
    return Number(
      await timeline(page).inputValue()
    )
  }).toBeGreaterThan(0)

  await playback(page).getByRole('button', {
    name: 'Pause',
    exact: true,
  }).click()

  const pausedStep =
    await timeline(page).inputValue()

  await page.waitForTimeout(800)

  await expect(timeline(page))
    .toHaveValue(pausedStep)
})

test('25 - Playback stops automatically and Replay works', async ({
  page,
}) => {
  await finish(page)

  const maximum = Number(
    await timeline(page).getAttribute('max')
  )

  await timeline(page).fill(
    String(maximum - 1)
  )

  await playback(page).getByLabel(
    'Playback speed'
  ).selectOption('3')

  await playback(page).getByRole('button', {
    name: 'Play',
    exact: true,
  }).click()

  await expect(
    playback(page).getByRole('status')
  ).toHaveText('Execution complete')

  await playback(page).getByRole('button', {
    name: 'Replay',
    exact: true,
  }).click()

  await expect(
    playback(page).getByRole('button', {
      name: 'Pause',
      exact: true,
    })
  ).toBeVisible()

  await playback(page).getByRole('button', {
    name: 'Pause',
    exact: true,
  }).click()

  expect(
    Number(await timeline(page).inputValue())
  ).toBeLessThan(maximum)
})

test('26 - Editing dataset pauses playback', async ({
  page,
}) => {
  await playback(page).getByRole('button', {
    name: 'Play',
    exact: true,
  }).click()

  await scoreInput(page, 1).fill('99')

  await expect(
    heap(page).getByText(
      /Dataset changed. Generate a new/
    )
  ).toBeVisible()

  await expect(
    playback(page).getByRole('button', {
      name: 'Play',
      exact: true,
    })
  ).toBeVisible()

  const pausedStep =
    await timeline(page).inputValue()

  await page.waitForTimeout(1200)

  await expect(timeline(page))
    .toHaveValue(pausedStep)
})

test('27 - Generating execution resets timeline', async ({
  page,
}) => {
  await finish(page)

  await generate(page)

  await expect(timeline(page))
    .toHaveValue('0')

  await expect(shortlist(page))
    .toHaveCount(0)
})

// ==========================================
// VISUALIZATION INTEGRITY
// ==========================================

test('28 - Tree and array stay synchronized', async ({
  page,
}) => {
  const maximum = Number(
    await timeline(page).getAttribute('max')
  )

  const checkpoints = [
    0,
    1,
    Math.floor(maximum / 4),
    Math.floor(maximum / 2),
    Math.floor(maximum * 0.75),
    maximum,
  ]

  for (const step of checkpoints) {
    await timeline(page).fill(String(step))

    const treeIds = await heap(page)
      .locator('.heap-node-id')
      .allTextContents()

    const arrayIds = await heap(page)
      .locator('.heap-array-cell span')
      .allTextContents()

    expect(treeIds).toEqual(arrayIds)

    const treeScores = await heap(page)
      .locator('.heap-node-score')
      .allTextContents()

    const arrayScores = await heap(page)
      .locator('.heap-array-cell strong')
      .allTextContents()

    expect(treeScores).toEqual(arrayScores)

    await expect(metric(page, 'Heap Size'))
      .toHaveText(String(treeIds.length))
  }
})

// ==========================================
// RESPONSIVE LAYOUT
// ==========================================

test('29 - Desktop, tablet and mobile have no page overflow', async ({
  page,
}) => {
  const widths = [1351, 796, 390]

  for (const width of widths) {
    await page.setViewportSize({
      width,
      height: 900,
    })

    await expect(heap(page)).toBeVisible()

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

test('30 - Heap interactions produce no uncaught browser errors', async ({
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

  await heap(page).getByRole('button', {
    name: /Add Candidate/,
  }).click()

  await generate(page)
  await finish(page)

  expect(errors).toEqual([])
})
