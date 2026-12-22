import {
  test,
  expect,
  type Page,
} from '@playwright/test'

import {
  DEFAULT_CANDIDATE_SKILLS,
  DEFAULT_REQUIRED_SKILLS,
  generateHashTableTrace,
} from '../../src/algorithms/hashTable'

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function visualizer(page: Page) {
  return page.locator('.hash-visualizer')
}

function candidateInputs(page: Page) {
  return visualizer(page).getByRole(
    'textbox',
    { name: /^Candidate skill \d+$/ }
  )
}

function requiredInputs(page: Page) {
  return visualizer(page).getByRole(
    'textbox',
    { name: /^Required skill \d+$/ }
  )
}

function candidateEditor(page: Page) {
  return visualizer(page)
    .locator('.hash-skill-editor')
    .filter({
      has: page.getByRole('heading', {
        name: 'Candidate Skills',
        exact: true,
      }),
    })
}

function requiredEditor(page: Page) {
  return visualizer(page)
    .locator('.hash-skill-editor')
    .filter({
      has: page.getByRole('heading', {
        name: 'Required Skills',
        exact: true,
      }),
    })
}

function metric(page: Page, label: string) {
  return visualizer(page)
    .locator('.hash-metric')
    .filter({
      has: page.getByText(label, {
        exact: true,
      }),
    })
    .locator('strong')
}

function statistic(page: Page, label: string) {
  return visualizer(page)
    .locator('.hash-statistics-grid > div')
    .filter({
      has: page.getByText(label, {
        exact: true,
      }),
    })
    .locator('strong')
}

function score(page: Page) {
  return visualizer(page)
    .locator('.hash-match-score')
}

function playback(page: Page) {
  return visualizer(page).getByRole(
    'region',
    { name: 'Algorithm playback controls' }
  )
}

function timeline(page: Page) {
  return playback(page).getByRole(
    'slider',
    { name: 'Algorithm execution step' }
  )
}

function bucket(page: Page, index: number) {
  return visualizer(page).getByRole(
    'button',
    {
      name: new RegExp(
        `^Bucket ${index}, \\d+ entries$`
      ),
    }
  )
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

async function generate(page: Page) {
  await visualizer(page).getByRole(
    'button',
    { name: 'Generate Execution', exact: true }
  ).click()
}

async function finish(page: Page) {
  const finishButton = playback(page).getByRole(
    'button',
    { name: /Finish/i }
  )

  if (await finishButton.isEnabled()) {
    await finishButton.click()
  }
}

async function restore(page: Page) {
  await visualizer(page).getByRole(
    'button',
    { name: 'Restore Defaults', exact: true }
  ).click()
}

async function setCandidateSkills(
  page: Page,
  skills: string[]
) {
  let count = await candidateInputs(page).count()

  while (count > skills.length) {
    await visualizer(page).getByRole(
      'button',
      {
        name: `Remove candidate skill ${count}`,
        exact: true,
      }
    ).click()

    count--
  }

  while (count < skills.length) {
    await candidateEditor(page).getByRole(
      'button',
      { name: /Add Skill/ }
    ).click()

    count++
  }

  for (let index = 0; index < skills.length; index++) {
    await candidateInputs(page)
      .nth(index)
      .fill(skills[index])
  }
}

async function setRequiredSkills(
  page: Page,
  skills: string[]
) {
  let count = await requiredInputs(page).count()

  while (count > skills.length) {
    await visualizer(page).getByRole(
      'button',
      {
        name: `Remove required skill ${count}`,
        exact: true,
      }
    ).click()

    count--
  }

  while (count < skills.length) {
    await requiredEditor(page).getByRole(
      'button',
      { name: /Add Skill/ }
    ).click()

    count++
  }

  for (let index = 0; index < skills.length; index++) {
    await requiredInputs(page)
      .nth(index)
      .fill(skills[index])
  }
}

async function configure(
  page: Page,
  candidates: string[],
  requirements: string[]
) {
  await setCandidateSkills(page, candidates)
  await setRequiredSkills(page, requirements)
  await generate(page)
}

async function goToStep(
  page: Page,
  index: number
) {
  await timeline(page).fill(String(index))

  await expect(timeline(page))
    .toHaveValue(String(index))
}

async function openHashTable(page: Page) {
  await page.goto('/')

  await page.getByText('DSA Explorer', {
    exact: true,
  }).first().click()

  await selectAlgorithm(page, 'Hash Table')

  await expect(visualizer(page)).toBeVisible()
}

// ==========================================
// DEFAULT REFERENCE TRACE
// ==========================================

const defaultTrace = generateHashTableTrace(
  DEFAULT_CANDIDATE_SKILLS,
  DEFAULT_REQUIRED_SKILLS
)

// ==========================================
// BEFORE EACH TEST
// ==========================================

test.beforeEach(async ({ page }) => {
  await openHashTable(page)
})

// ==========================================
// 1. INITIALIZATION AND DATASET CONFIGURATION
// ==========================================

test('01 - Hash Table visualizer loads correctly', async ({
  page,
}) => {
  await expect(visualizer(page)).toBeVisible()

  await expect(
    visualizer(page).getByRole('heading', {
      name: 'Configure Skill Dataset',
      exact: true,
    })
  ).toBeVisible()

  await expect(
    visualizer(page).getByRole('heading', {
      name: 'Hash Table Buckets',
      exact: true,
    })
  ).toBeVisible()

  await expect(
    visualizer(page).getByRole('heading', {
      name: 'Separate Chaining',
      exact: true,
    })
  ).toBeVisible()
})

test('02 - Default candidate and required skills are correct', async ({
  page,
}) => {
  await expect(candidateInputs(page))
    .toHaveCount(DEFAULT_CANDIDATE_SKILLS.length)

  await expect(requiredInputs(page))
    .toHaveCount(DEFAULT_REQUIRED_SKILLS.length)

  for (
    let index = 0;
    index < DEFAULT_CANDIDATE_SKILLS.length;
    index++
  ) {
    await expect(
      candidateInputs(page).nth(index)
    ).toHaveValue(DEFAULT_CANDIDATE_SKILLS[index])
  }

  for (
    let index = 0;
    index < DEFAULT_REQUIRED_SKILLS.length;
    index++
  ) {
    await expect(
      requiredInputs(page).nth(index)
    ).toHaveValue(DEFAULT_REQUIRED_SKILLS[index])
  }
})

test('03 - All 101 buckets are initially empty', async ({
  page,
}) => {
  await expect(
    visualizer(page).locator('.hash-bucket')
  ).toHaveCount(101)

  await expect(
    visualizer(page).locator('.hash-bucket-occupied')
  ).toHaveCount(0)

  await expect(
    visualizer(page).getByRole('button', {
      name: /^Bucket \d+, 0 entries$/,
    })
  ).toHaveCount(101)

  await expect(metric(page, 'Stored Skills'))
    .toHaveText('0')

  await expect(score(page)).toHaveText('Pending')
})

test('04 - Candidate skills can be edited', async ({
  page,
}) => {
  await candidateInputs(page).first().fill('TypeScript')

  await expect(candidateInputs(page).first())
    .toHaveValue('TypeScript')

  await expect(
    visualizer(page).getByText(
      /Dataset changed\. Generate a new/
    )
  ).toBeVisible()
})

test('05 - Required skills can be edited', async ({
  page,
}) => {
  await requiredInputs(page).first().fill('MongoDB')

  await expect(requiredInputs(page).first())
    .toHaveValue('MongoDB')

  await expect(
    visualizer(page).getByText(
      /Dataset changed\. Generate a new/
    )
  ).toBeVisible()
})

test('06 - Candidate skill rows can be added and removed', async ({
  page,
}) => {
  const initialCount =
    await candidateInputs(page).count()

  await candidateEditor(page).getByRole(
    'button',
    { name: /Add Skill/ }
  ).click()

  await expect(candidateInputs(page))
    .toHaveCount(initialCount + 1)

  await candidateInputs(page).last().fill('Linux')

  await expect(candidateInputs(page).last())
    .toHaveValue('Linux')

  await visualizer(page).getByRole(
    'button',
    {
      name: `Remove candidate skill ${initialCount + 1}`,
      exact: true,
    }
  ).click()

  await expect(candidateInputs(page))
    .toHaveCount(initialCount)
})

test('07 - Required skill rows can be added and removed', async ({
  page,
}) => {
  const initialCount =
    await requiredInputs(page).count()

  await requiredEditor(page).getByRole(
    'button',
    { name: /Add Skill/ }
  ).click()

  await expect(requiredInputs(page))
    .toHaveCount(initialCount + 1)

  await requiredInputs(page).last().fill('Linux')

  await visualizer(page).getByRole(
    'button',
    {
      name: `Remove required skill ${initialCount + 1}`,
      exact: true,
    }
  ).click()

  await expect(requiredInputs(page))
    .toHaveCount(initialCount)
})

test('08 - Candidate editor enforces the 30-skill limit', async ({
  page,
}) => {
  const addButton = candidateEditor(page)
    .getByRole('button', {
      name: /Add Skill/,
    })

  let count = await candidateInputs(page).count()

  while (count < 30) {
    await addButton.click()
    count++
  }

  await expect(candidateInputs(page)).toHaveCount(30)
  await expect(addButton).toBeDisabled()
})

test('09 - Required editor enforces the 30-skill limit', async ({
  page,
}) => {
  const addButton = requiredEditor(page)
    .getByRole('button', {
      name: /Add Skill/,
    })

  let count = await requiredInputs(page).count()

  while (count < 30) {
    await addButton.click()
    count++
  }

  await expect(requiredInputs(page)).toHaveCount(30)
  await expect(addButton).toBeDisabled()
})

test('10 - Skill inputs enforce the 80-character limit', async ({
  page,
}) => {
  const input = candidateInputs(page).first()

  await expect(input)
    .toHaveAttribute('maxlength', '80')

  await input.fill('a'.repeat(80))

  await input.press('End')
  await input.press('b')

  await expect(input)
    .toHaveValue('a'.repeat(80))

  await expect(requiredInputs(page).first())
    .toHaveAttribute('maxlength', '80')
})

// ==========================================
// 2. MATCHING RESULTS AND STATISTICS
// ==========================================

test('11 - Default execution produces the correct matching results', async ({
  page,
}) => {
  await finish(page)

  await expect(score(page)).toHaveText('66.67%')

  await expect(
    visualizer(page)
      .locator('.hash-result-matched .hash-result-skill strong')
  ).toHaveText([
    'python',
    'sql',
    'git',
    'docker',
  ])

  await expect(
    visualizer(page)
      .locator('.hash-result-missing .hash-result-skill strong')
  ).toHaveText([
    'react',
    'java',
  ])

  await expect(
    visualizer(page).locator('.hash-complete')
  ).toHaveText('Qualification matching complete.')
})

test('12 - Final operation counters match the execution engine', async ({
  page,
}) => {
  await finish(page)

  const counters = defaultTrace.counters

  const expectedMetrics = {
    'Total Buckets': 101,
    'Stored Skills': counters.successfulInsertions,
    'Occupied Buckets': defaultTrace.occupiedBuckets,
    'Collisions': counters.collisions,
    'Duplicates Prevented': counters.duplicates,
    'Chain Comparisons': counters.chainComparisons,
    'Hash Calculations': counters.hashCalculations,
    'Searches': counters.searches,
    'Successful Searches': counters.successfulSearches,
    'Unsuccessful Searches': counters.unsuccessfulSearches,
  }

  for (
    const [label, value] of Object.entries(expectedMetrics)
  ) {
    await expect(metric(page, label))
      .toHaveText(String(value))
  }
})

test('13 - Final Hash Table statistics are correct', async ({
  page,
}) => {
  await finish(page)

  const expectedStatistics = {
    'Table Capacity': '101',

    'Load Factor':
      defaultTrace.loadFactor.toFixed(3),

    'Longest Chain':
      String(defaultTrace.longestChain),

    'Empty Buckets':
      String(101 - defaultTrace.occupiedBuckets),

    'Insertion Attempts':
      String(defaultTrace.counters.insertionAttempts),

    'Ignored Inputs':
      String(defaultTrace.counters.ignoredInputs),
  }

  for (
    const [label, value] of Object.entries(expectedStatistics)
  ) {
    await expect(statistic(page, label))
      .toHaveText(value)
  }
})

test('14 - All required skills matched produces 100 percent', async ({
  page,
}) => {
  await configure(
    page,
    ['Python', 'SQL'],
    ['Python', 'SQL']
  )

  await finish(page)

  await expect(score(page)).toHaveText('100%')

  await expect(metric(page, 'Successful Searches'))
    .toHaveText('2')

  await expect(metric(page, 'Unsuccessful Searches'))
    .toHaveText('0')

  await expect(
    visualizer(page).getByRole('progressbar', {
      name: 'Skill matching score',
    })
  ).toHaveAttribute('aria-valuenow', '100')
})

test('15 - No matching skills produces zero percent', async ({
  page,
}) => {
  await configure(
    page,
    ['Python'],
    ['Java', 'React']
  )

  await finish(page)

  await expect(score(page)).toHaveText('0%')

  await expect(metric(page, 'Successful Searches'))
    .toHaveText('0')

  await expect(metric(page, 'Unsuccessful Searches'))
    .toHaveText('2')
})

test('16 - Partial qualification matching produces 50 percent', async ({
  page,
}) => {
  await configure(
    page,
    ['Python'],
    ['Python', 'SQL']
  )

  await finish(page)

  await expect(score(page)).toHaveText('50%')

  await expect(
    visualizer(page)
      .locator('.hash-result-matched .hash-result-skill strong')
  ).toHaveText(['python'])

  await expect(
    visualizer(page)
      .locator('.hash-result-missing .hash-result-skill strong')
  ).toHaveText(['sql'])
})

test('17 - Duplicate candidate skills and requirements are handled', async ({
  page,
}) => {
  await configure(
    page,
    ['Python', 'PYTHON', ' python ', 'SQL'],
    ['Python', 'PYTHON', 'React']
  )

  await finish(page)

  await expect(metric(page, 'Stored Skills'))
    .toHaveText('2')

  await expect(metric(page, 'Duplicates Prevented'))
    .toHaveText('2')

  await expect(metric(page, 'Searches'))
    .toHaveText('2')

  await expect(score(page)).toHaveText('50%')
})

test('18 - Empty candidate dataset is handled correctly', async ({
  page,
}) => {
  await configure(
    page,
    [],
    ['Python', 'SQL']
  )

  await finish(page)

  await expect(candidateInputs(page)).toHaveCount(0)

  await expect(metric(page, 'Stored Skills'))
    .toHaveText('0')

  await expect(score(page)).toHaveText('0%')
})

test('19 - Empty requirements produce an N/A score', async ({
  page,
}) => {
  await configure(
    page,
    ['Python'],
    []
  )

  await finish(page)

  await expect(requiredInputs(page)).toHaveCount(0)

  await expect(metric(page, 'Searches'))
    .toHaveText('0')

  await expect(score(page)).toHaveText('N/A')
})

test('20 - Blank candidate skills are ignored', async ({
  page,
}) => {
  await configure(
    page,
    ['', ' ', 'Python'],
    ['Python', '']
  )

  await finish(page)

  await expect(metric(page, 'Stored Skills'))
    .toHaveText('1')

  await expect(statistic(page, 'Ignored Inputs'))
    .toHaveText('2')

  await expect(metric(page, 'Searches'))
    .toHaveText('1')

  await expect(score(page)).toHaveText('100%')
})

// ==========================================
// 3. ALGORITHM VISUALIZATION
// ==========================================

test('21 - String normalization is displayed correctly', async ({
  page,
}) => {
  const candidates = [' PYTHON ']
  const requirements = ['Python']

  await configure(page, candidates, requirements)

  const trace = generateHashTableTrace(
    candidates,
    requirements
  )

  const stepIndex = trace.steps.findIndex(
    step =>
      step.phase === 'normalize' &&
      step.action === 'insert'
  )

  expect(stepIndex).toBeGreaterThanOrEqual(0)

  await goToStep(page, stepIndex)

  await expect(
    visualizer(page)
      .locator('.hash-normalization-value code')
      .first()
  ).toHaveText('" PYTHON "')

  await expect(
    visualizer(page)
      .locator('.hash-normalization-value code')
      .last()
  ).toHaveText('"python"')
})

test('22 - Polynomial character calculations are displayed', async ({
  page,
}) => {
  const candidates = ['aa']
  const requirements = ['aa']

  await configure(page, candidates, requirements)

  const trace = generateHashTableTrace(
    candidates,
    requirements
  )

  const stepIndex = trace.steps.findIndex(
    step =>
      step.action === 'insert' &&
      step.phase === 'bucket-selection'
  )

  expect(stepIndex).toBeGreaterThanOrEqual(0)

  await goToStep(page, stepIndex)

  const rows = visualizer(page)
    .locator('.hash-calculation-table tbody tr')

  await expect(rows).toHaveCount(2)

  await expect(rows.first().locator('td').nth(0))
    .toHaveText('a')

  await expect(rows.first().locator('td').nth(1))
    .toHaveText('97')

  await expect(rows.first().locator('td').nth(4))
    .toHaveText('97')

  await expect(rows.last().locator('td').nth(4))
    .toHaveText('74')

  await expect(
    visualizer(page).locator('.hash-current-value strong')
  ).toHaveText('74')

  await expect(bucket(page, 74))
    .toHaveClass(/hash-bucket-active/)
})

test('23 - Collisions are displayed using separate chaining', async ({
  page,
}) => {
  await configure(
    page,
    ['aa', 'di'],
    ['aa', 'di']
  )

  await finish(page)

  await expect(metric(page, 'Collisions'))
    .toHaveText('1')

  await expect(metric(page, 'Occupied Buckets'))
    .toHaveText('1')

  await expect(statistic(page, 'Longest Chain'))
    .toHaveText('2')

  await expect(bucket(page, 74))
    .toHaveClass(/hash-bucket-collision/)

  await bucket(page, 74).click()

  await expect(
    visualizer(page).locator('.hash-chain-node strong')
  ).toHaveText(['aa', 'di'])

  await expect(score(page)).toHaveText('100%')
})

test('24 - Equal hashes do not create false qualification matches', async ({
  page,
}) => {
  await configure(
    page,
    ['aa'],
    ['di']
  )

  await finish(page)

  await expect(score(page)).toHaveText('0%')

  await expect(
    visualizer(page)
      .locator('.hash-result-missing .hash-result-skill strong')
  ).toHaveText(['di'])

  await expect(metric(page, 'Chain Comparisons'))
    .toHaveText('1')
})

test('25 - Manual bucket inspection and follow execution work', async ({
  page,
}) => {
  await finish(page)

  const occupiedIndex =
    defaultTrace.buckets.findIndex(
      entries => entries.length > 0
    )

  const emptyIndex =
    defaultTrace.buckets.findIndex(
      entries => entries.length === 0
    )

  expect(occupiedIndex).toBeGreaterThanOrEqual(0)
  expect(emptyIndex).toBeGreaterThanOrEqual(0)

  await bucket(page, occupiedIndex).click()

  await expect(bucket(page, occupiedIndex))
    .toHaveAttribute('aria-pressed', 'true')

  await expect(
    visualizer(page).locator('.hash-chain-node strong')
  ).toHaveText(defaultTrace.buckets[occupiedIndex])

  await expect(
    visualizer(page).getByText(
      'Manual inspection',
      { exact: true }
    )
  ).toBeVisible()

  await bucket(page, emptyIndex).click()

  await expect(
    visualizer(page).locator('.hash-chain-empty')
  ).toHaveText('Empty')

  await expect(bucket(page, occupiedIndex))
    .toHaveAttribute('aria-pressed', 'false')

  await visualizer(page).getByRole(
    'button',
    { name: 'Follow Execution', exact: true }
  ).click()

  await expect(bucket(page, emptyIndex))
    .toHaveAttribute('aria-pressed', 'false')

  await expect(
    visualizer(page).getByText(
      'No bucket selected',
      { exact: true }
    )
  ).toBeVisible()
})

// ==========================================
// 4. PLAYBACK AND DATASET MANAGEMENT
// ==========================================

test('26 - Playback navigation and restart work correctly', async ({
  page,
}) => {
  await expect(timeline(page)).toHaveValue('0')

  await playback(page).getByRole(
    'button',
    { name: /Next/i }
  ).click()

  await expect(timeline(page)).toHaveValue('1')

  await playback(page).getByRole(
    'button',
    { name: /Previous/i }
  ).click()

  await expect(timeline(page)).toHaveValue('0')

  await goToStep(page, 5)

  await finish(page)

  await expect(timeline(page))
    .toHaveValue(String(defaultTrace.steps.length - 1))

  await expect(score(page)).toHaveText('66.67%')

  await playback(page).getByRole(
    'button',
    { name: /Reset execution/i }
  ).click()

  await expect(timeline(page)).toHaveValue('0')

  await expect(score(page)).toHaveText('Pending')

  await expect(metric(page, 'Stored Skills'))
    .toHaveText('0')
})

test('27 - Dataset changes require regeneration and defaults can be restored', async ({
  page,
}) => {
  await finish(page)

  await setCandidateSkills(page, ['Java'])
  await setRequiredSkills(page, ['Java'])

  await expect(
    visualizer(page).getByText(
      /Dataset changed\. Generate a new/
    )
  ).toBeVisible()

  // The previous execution remains visible
  // until the new dataset is generated.

  await expect(score(page)).toHaveText('66.67%')

  await generate(page)

  await expect(
    visualizer(page).getByText(
      /Dataset changed\. Generate a new/
    )
  ).toHaveCount(0)

  await expect(score(page)).toHaveText('Pending')

  await finish(page)

  await expect(score(page)).toHaveText('100%')

  await restore(page)

  await expect(candidateInputs(page))
    .toHaveCount(DEFAULT_CANDIDATE_SKILLS.length)

  await expect(requiredInputs(page))
    .toHaveCount(DEFAULT_REQUIRED_SKILLS.length)

  await expect(score(page)).toHaveText('Pending')

  await finish(page)

  await expect(score(page)).toHaveText('66.67%')
})

// ==========================================
// 5. INTEGRATION AND RESPONSIVENESS
// ==========================================

test('28 - Switching between DSA algorithms works correctly', async ({
  page,
}) => {
  await selectAlgorithm(page, 'Max Heap')

  await expect(
    page.locator('.heap-visualizer')
  ).toBeVisible()

  await selectAlgorithm(page, 'Merge Sort')

  await expect(
    page.locator('.merge-visualizer')
  ).toBeVisible()

  await selectAlgorithm(page, 'Hash Table')

  await expect(visualizer(page)).toBeVisible()

  await finish(page)

  await expect(score(page)).toHaveText('66.67%')
})

test('29 - Desktop, tablet and mobile layouts have no page overflow', async ({
  page,
}) => {
  const widths = [1351, 796, 390]

  for (const width of widths) {
    await page.setViewportSize({
      width,
      height: 900,
    })

    await expect(visualizer(page)).toBeVisible()

    await expect(
      visualizer(page).locator('.hash-bucket')
    ).toHaveCount(101)

    await finish(page)

    await expect(score(page)).toHaveText('66.67%')

    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,

      documentWidth:
        document.documentElement.scrollWidth,

      bodyWidth: document.body.scrollWidth,
    }))

    expect(dimensions.documentWidth)
      .toBeLessThanOrEqual(dimensions.viewport + 1)

    expect(dimensions.bodyWidth)
      .toBeLessThanOrEqual(dimensions.viewport + 1)
  }
})

test('30 - Hash Table execution produces no uncaught runtime errors', async ({
  page,
}) => {
  const errors: string[] = []

  page.on('pageerror', error => {
    errors.push(error.message)
  })

  await page.reload()

  await page.getByText('DSA Explorer', {
    exact: true,
  }).first().click()

  await selectAlgorithm(page, 'Hash Table')

  await expect(visualizer(page)).toBeVisible()

  await configure(
    page,
    ['Python', 'PYTHON', 'aa', 'di', ''],
    ['Python', 'di', 'React']
  )

  await finish(page)

  await expect(score(page)).toHaveText('66.67%')

  await bucket(page, 74).click()

  await expect(
    visualizer(page).locator('.hash-chain-node strong')
  ).toHaveText(['aa', 'di'])

  await restore(page)

  await finish(page)

  await expect(score(page)).toHaveText('66.67%')

  expect(errors).toEqual([])
})
