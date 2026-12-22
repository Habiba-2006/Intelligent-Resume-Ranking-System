import {
  test,
  expect,
  type Page,
} from '@playwright/test'

// ==========================================
// SELECTOR HELPERS
// ==========================================

function visualizer(page: Page) {
  return page.locator('.trie-visualizer')
}

function playback(page: Page) {
  return page.getByRole('region', {
    name: 'Algorithm playback controls',
  })
}

function dictionaryInputs(page: Page) {
  return visualizer(page).getByRole(
    'textbox',
    {
      name: /^Dictionary skill \d+$/,
    }
  )
}

function queryInput(page: Page) {
  return visualizer(page).getByRole(
    'textbox',
    {
      name: 'Search Query',
      exact: true,
    }
  )
}

function metric(page: Page, label: string) {
  return visualizer(page)
    .locator('.trie-metric')
    .filter({
      has: page.getByText(label, {
        exact: true,
      }),
    })
    .locator('strong')
}

function statistic(
  page: Page,
  label: string
) {
  return visualizer(page)
    .locator('.trie-statistics-grid > div')
    .filter({
      has: page.getByText(label, {
        exact: true,
      }),
    })
    .locator('strong')
}

function inspector(
  page: Page,
  label: string
) {
  return visualizer(page)
    .locator('.trie-inspector-grid > div')
    .filter({
      has: page.getByText(label, {
        exact: true,
      }),
    })
    .locator('strong')
}

function resultStatus(page: Page) {
  return visualizer(page)
    .locator('.trie-result-status strong')
}

function suggestions(page: Page) {
  return visualizer(page)
    .locator('.trie-suggestion strong')
}

function storedSkills(page: Page) {
  return visualizer(page)
    .locator('.trie-stored-skill')
}

function treeNodes(page: Page) {
  return visualizer(page)
    .locator('.trie-tree-node')
}

function timeline(page: Page) {
  return playback(page).getByRole(
    'slider',
    {
      name: 'Algorithm execution step',
    }
  )
}

// ==========================================
// ACTION HELPERS
// ==========================================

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

async function openTrie(page: Page) {
  await page.goto('/')

  await page.getByText('DSA Explorer', {
    exact: true,
  }).first().click()

  await selectAlgorithm(page, 'Trie')

  await expect(
    visualizer(page)
  ).toBeVisible()
}

async function selectMode(
  page: Page,
  mode: 'Exact Search' |
        'Prefix Search' |
        'Autocomplete'
) {
  await visualizer(page)
    .locator('.trie-mode-button')
    .filter({
      has: page.getByText(mode, {
        exact: true,
      }),
    })
    .click()
}

async function generate(page: Page) {
  await visualizer(page)
    .getByRole('button', {
      name: 'Generate Execution',
      exact: true,
    })
    .click()
}

async function finish(page: Page) {
  const button = playback(page)
    .getByRole('button', {
      name: /Finish/i,
    })

  if (await button.isEnabled()) {
    await button.click()
  }
}

async function restoreDefaults(page: Page) {
  await visualizer(page)
    .getByRole('button', {
      name: 'Restore Defaults',
      exact: true,
    })
    .click()
}

async function setDictionary(
  page: Page,
  skills: string[]
) {
  const currentCount =
    await dictionaryInputs(page).count()

  if (currentCount > skills.length) {

    for (
      let index = currentCount;
      index > skills.length;
      index--
    ) {

      await visualizer(page)
        .getByRole('button', {
          name: `Remove dictionary skill ${index}`,
          exact: true,
        })
        .click()
    }

  } else if (currentCount < skills.length) {

    for (
      let index = currentCount;
      index < skills.length;
      index++
    ) {

      await visualizer(page)
        .getByRole('button', {
          name: '+ Add Skill',
          exact: true,
        })
        .click()
    }
  }

  for (
    let index = 0;
    index < skills.length;
    index++
  ) {

    await dictionaryInputs(page)
      .nth(index)
      .fill(skills[index])
  }

  await expect(
    dictionaryInputs(page)
  ).toHaveCount(skills.length)
}

async function configure(
  page: Page,
  skills: string[],
  query: string,
  mode: 'Exact Search' |
        'Prefix Search' |
        'Autocomplete'
) {
  await setDictionary(page, skills)

  await queryInput(page).fill(query)

  await selectMode(page, mode)

  await generate(page)
}

async function goToStep(
  page: Page,
  step: number
) {
  await timeline(page).fill(String(step))
}

// ==========================================
// INITIALIZATION
// ==========================================

test.beforeEach(async ({ page }) => {
  await openTrie(page)
})

// ==========================================
// 01 - INITIAL WORKSPACE
// ==========================================

test('01 - Trie workspace initializes', async ({
  page,
}) => {

  await expect(
    visualizer(page)
  ).toBeVisible()

  await expect(
    visualizer(page).getByRole('heading', {
      name: 'Configure Skill Dictionary',
    })
  ).toBeVisible()

  await expect(
    visualizer(page).getByRole('heading', {
      name: 'Interactive Trie Tree',
    })
  ).toBeVisible()

  await expect(
    playback(page)
  ).toBeVisible()
})

// ==========================================
// 02 - DEFAULT DATASET
// ==========================================

test('02 - Default dataset is correct', async ({
  page,
}) => {

  await expect(
    dictionaryInputs(page)
  ).toHaveCount(11)

  await expect(
    dictionaryInputs(page).first()
  ).toHaveValue('Java')

  await expect(
    queryInput(page)
  ).toHaveValue('ja')

  await expect(
    visualizer(page)
      .locator('.trie-mode-button')
      .filter({
        has: page.getByText('Autocomplete', {
          exact: true,
        }),
      })
  ).toHaveAttribute('aria-pressed', 'true')
})

// ==========================================
// 03 - EMPTY ROOT
// ==========================================

test('03 - Initial Trie contains only root', async ({
  page,
}) => {

  await expect(
    treeNodes(page)
  ).toHaveCount(1)

  await expect(
    metric(page, 'Total Nodes')
  ).toHaveText('1')

  await expect(
    metric(page, 'Stored Skills')
  ).toHaveText('0')

  await expect(
    resultStatus(page)
  ).toHaveText('Pending')
})

// ==========================================
// 04 - ADD DICTIONARY ENTRY
// ==========================================

test('04 - Add a dictionary skill', async ({
  page,
}) => {

  await visualizer(page)
    .getByRole('button', {
      name: '+ Add Skill',
      exact: true,
    })
    .click()

  await expect(
    dictionaryInputs(page)
  ).toHaveCount(12)

  await dictionaryInputs(page)
    .last()
    .fill('Docker')

  await expect(
    dictionaryInputs(page).last()
  ).toHaveValue('Docker')
})

// ==========================================
// 05 - REMOVE DICTIONARY ENTRY
// ==========================================

test('05 - Remove a dictionary skill', async ({
  page,
}) => {

  await visualizer(page)
    .getByRole('button', {
      name: 'Remove dictionary skill 1',
      exact: true,
    })
    .click()

  await expect(
    dictionaryInputs(page)
  ).toHaveCount(10)

  await expect(
    dictionaryInputs(page).first()
  ).toHaveValue('JavaScript')
})

// ==========================================
// 06 - MAXIMUM ENTRY COUNT
// ==========================================

test('06 - Enforces maximum dictionary size', async ({
  page,
}) => {

  const addButton = visualizer(page)
    .getByRole('button', {
      name: '+ Add Skill',
      exact: true,
    })

  for (let index = 11; index < 30; index++) {
    await addButton.click()
  }

  await expect(
    dictionaryInputs(page)
  ).toHaveCount(30)

  await expect(
    addButton
  ).toBeDisabled()
})

// ==========================================
// 07 - MAXIMUM INPUT LENGTH
// ==========================================

test('07 - Enforces maximum input length', async ({
  page,
}) => {

  await dictionaryInputs(page)
    .first()
    .fill('a'.repeat(100))

  await queryInput(page)
    .fill('b'.repeat(100))

  await expect(
    dictionaryInputs(page).first()
  ).toHaveValue('a'.repeat(80))

  await expect(
    queryInput(page)
  ).toHaveValue('b'.repeat(80))
})

// ==========================================
// 08 - DEFAULT AUTOCOMPLETE
// ==========================================

test('08 - Default autocomplete results', async ({
  page,
}) => {

  await finish(page)

  await expect(
    resultStatus(page)
  ).toHaveText('Suggestions Found')

  await expect(
    suggestions(page)
  ).toHaveText([
    'java',
    'javascript',
  ])

  await expect(
    metric(page, 'Stored Skills')
  ).toHaveText('10')

  await expect(
    metric(page, 'Duplicates Prevented')
  ).toHaveText('1')
})

// ==========================================
// 09 - EXACT SEARCH SUCCESS
// ==========================================

test('09 - Exact search finds complete skill', async ({
  page,
}) => {

  await configure(
    page,
    ['Python', 'Java'],
    'Python',
    'Exact Search'
  )

  await finish(page)

  await expect(
    resultStatus(page)
  ).toHaveText('Exact Skill Found')
})

// ==========================================
// 10 - EXACT SEARCH FAILURE
// ==========================================

test('10 - Exact search rejects partial word', async ({
  page,
}) => {

  await configure(
    page,
    ['JavaScript'],
    'java',
    'Exact Search'
  )

  await finish(page)

  await expect(
    resultStatus(page)
  ).toHaveText('Exact Skill Not Found')
})

// ==========================================
// 11 - PREFIX SEARCH SUCCESS
// ==========================================

test('11 - Prefix search finds partial word', async ({
  page,
}) => {

  await configure(
    page,
    ['JavaScript'],
    'java',
    'Prefix Search'
  )

  await finish(page)

  await expect(
    resultStatus(page)
  ).toHaveText('Prefix Found')
})

// ==========================================
// 12 - PREFIX SEARCH FAILURE
// ==========================================

test('12 - Prefix search rejects missing branch', async ({
  page,
}) => {

  await configure(
    page,
    ['JavaScript', 'Python'],
    'sql',
    'Prefix Search'
  )

  await finish(page)

  await expect(
    resultStatus(page)
  ).toHaveText('Prefix Not Found')
})

// ==========================================
// 13 - CUSTOM AUTOCOMPLETE
// ==========================================

test('13 - Autocomplete follows ASCII order', async ({
  page,
}) => {

  await configure(
    page,
    ['C++', 'C#', 'C'],
    'c',
    'Autocomplete'
  )

  await finish(page)

  await expect(
    suggestions(page)
  ).toHaveText([
    'c',
    'c#',
    'c++',
  ])

  await expect(
    metric(page, 'Suggestions Found')
  ).toHaveText('3')
})

// ==========================================
// 14 - NO AUTOCOMPLETE MATCHES
// ==========================================

test('14 - Autocomplete handles missing skills', async ({
  page,
}) => {

  await configure(
    page,
    ['Python', 'Java'],
    'docker',
    'Autocomplete'
  )

  await finish(page)

  await expect(
    resultStatus(page)
  ).toHaveText('No Suggestions')

  await expect(
    suggestions(page)
  ).toHaveCount(0)
})

// ==========================================
// 15 - DUPLICATE PREVENTION
// ==========================================

test('15 - Duplicate skills are prevented', async ({
  page,
}) => {

  await configure(
    page,
    ['Java', 'JAVA', ' java '],
    'j',
    'Autocomplete'
  )

  await finish(page)

  await expect(
    metric(page, 'Stored Skills')
  ).toHaveText('1')

  await expect(
    metric(page, 'Duplicates Prevented')
  ).toHaveText('2')

  await expect(
    suggestions(page)
  ).toHaveText(['java'])
})

// ==========================================
// 16 - NORMALIZATION
// ==========================================

test('16 - Normalizes Unicode and whitespace', async ({
  page,
}) => {

  await configure(
    page,
    [' PYTHON🚀 ', 'café'],
    ' PYTHON ',
    'Exact Search'
  )

  await finish(page)

  await expect(
    resultStatus(page)
  ).toHaveText('Exact Skill Found')

  await expect(
    storedSkills(page)
  ).toHaveText([
    'caf',
    'python',
  ])
})

// ==========================================
// 17 - EMPTY DICTIONARY
// ==========================================

test('17 - Handles an empty dictionary', async ({
  page,
}) => {

  await configure(
    page,
    [],
    'java',
    'Exact Search'
  )

  await finish(page)

  await expect(
    treeNodes(page)
  ).toHaveCount(1)

  await expect(
    metric(page, 'Stored Skills')
  ).toHaveText('0')

  await expect(
    resultStatus(page)
  ).toHaveText('Exact Skill Not Found')
})

// ==========================================
// 18 - EMPTY QUERY
// ==========================================

test('18 - Handles an empty query', async ({
  page,
}) => {

  await configure(
    page,
    ['Java', 'Python'],
    '',
    'Autocomplete'
  )

  await finish(page)

  await expect(
    resultStatus(page)
  ).toHaveText('No Suggestions')

  await expect(
    suggestions(page)
  ).toHaveCount(0)
})

// ==========================================
// 19 - IGNORED INPUTS
// ==========================================

test('19 - Ignores blank dictionary entries', async ({
  page,
}) => {

  await configure(
    page,
    ['', '   ', '中文', 'Java'],
    'java',
    'Exact Search'
  )

  await finish(page)

  await expect(
    statistic(page, 'Ignored Inputs')
  ).toHaveText('3')

  await expect(
    metric(page, 'Stored Skills')
  ).toHaveText('1')
})

// ==========================================
// 20 - SHARED PREFIX STRUCTURE
// ==========================================

test('20 - Shared prefixes reuse nodes', async ({
  page,
}) => {

  await configure(
    page,
    ['Java', 'JavaScript'],
    'java',
    'Exact Search'
  )

  await finish(page)

  await expect(
    treeNodes(page)
  ).toHaveCount(11)

  await expect(
    metric(page, 'Nodes Created')
  ).toHaveText('10')

  await expect(
    metric(page, 'Nodes Reused')
  ).toHaveText('4')

  await expect(
    statistic(page, 'Total Edges')
  ).toHaveText('10')

  await expect(
    statistic(page, 'Maximum Depth')
  ).toHaveText('10')
})

// ==========================================
// 21 - TERMINAL NODES
// ==========================================

test('21 - Complete words have terminal markers', async ({
  page,
}) => {

  await configure(
    page,
    ['Java', 'JavaScript'],
    'java',
    'Autocomplete'
  )

  await finish(page)

  await expect(
    visualizer(page)
      .locator('.trie-tree-node-terminal')
  ).toHaveCount(2)

  await expect(
    storedSkills(page)
  ).toHaveText([
    'java',
    'javascript',
  ])
})

// ==========================================
// 22 - NODE INSPECTION
// ==========================================

test('22 - Manually inspect a terminal node', async ({
  page,
}) => {

  await configure(
    page,
    ['Java', 'JavaScript'],
    'java',
    'Exact Search'
  )

  await finish(page)

  const javaNode = visualizer(page)
    .getByRole('button', {
      name: 'Node "java", complete word',
      exact: true,
    })

  await javaNode.click()

  await expect(
    javaNode
  ).toHaveAttribute('aria-pressed', 'true')

  await expect(
    inspector(page, 'Prefix')
  ).toHaveText('"java"')

  await expect(
    inspector(page, 'End of Word')
  ).toHaveText('Yes')

  await expect(
    inspector(page, 'Depth')
  ).toHaveText('4')

  await expect(
    inspector(page, 'Occupied Child Slots')
  ).toHaveText('1/128')
})

// ==========================================
// 23 - CHILD NODE INSPECTION
// ==========================================

test('23 - Inspect child and follow execution', async ({
  page,
}) => {

  await configure(
    page,
    ['Java'],
    'ja',
    'Prefix Search'
  )

  await finish(page)

  await visualizer(page)
    .getByRole('button', {
      name: 'Root node',
      exact: true,
    })
    .click()

  await visualizer(page)
    .getByRole('button', {
      name: 'Inspect child "j"',
      exact: true,
    })
    .click()

  await expect(
    inspector(page, 'Prefix')
  ).toHaveText('"j"')

  await visualizer(page)
    .getByRole('button', {
      name: 'Follow Execution',
      exact: true,
    })
    .click()

  await expect(
    visualizer(page)
      .getByText('No node selected', {
        exact: true,
      })
  ).toBeVisible()
})

// ==========================================
// 24 - PLAYBACK NAVIGATION
// ==========================================

test('24 - Playback next previous finish reset', async ({
  page,
}) => {

  await expect(
    timeline(page)
  ).toHaveValue('0')

  await playback(page)
    .getByRole('button', {
      name: /Next/i,
    })
    .click()

  await expect(
    timeline(page)
  ).toHaveValue('1')

  await playback(page)
    .getByRole('button', {
      name: /Previous/i,
    })
    .click()

  await expect(
    timeline(page)
  ).toHaveValue('0')

  await finish(page)

  await expect(
    resultStatus(page)
  ).toHaveText('Suggestions Found')

  await playback(page)
    .getByRole('button', {
      name: /Reset execution/i,
    })
    .click()

  await expect(
    timeline(page)
  ).toHaveValue('0')

  await expect(
    treeNodes(page)
  ).toHaveCount(1)
})

// ==========================================
// 25 - TIMELINE AND AUTOMATIC PLAYBACK
// ==========================================

test('25 - Timeline and play pause controls', async ({
  page,
}) => {

  await goToStep(page, 5)

  await expect(
    timeline(page)
  ).toHaveValue('5')

  await playback(page)
    .getByRole('button', {
      name: /^Play$/i,
    })
    .click()

  await expect.poll(
    async () =>
      Number(await timeline(page).inputValue()),
    {
      timeout: 5000,
    }
  ).toBeGreaterThan(5)

  await playback(page)
    .getByRole('button', {
      name: /Pause/i,
    })
    .click()

  const pausedStep =
    await timeline(page).inputValue()

  await page.waitForTimeout(1200)

  await expect(
    timeline(page)
  ).toHaveValue(pausedStep)
})

// ==========================================
// 26 - DIRTY DATASET AND RESTORE
// ==========================================

test('26 - Dataset changes require regeneration', async ({
  page,
}) => {

  await finish(page)

  await queryInput(page).fill('python')

  await expect(
    visualizer(page).getByText(
      /Dataset changed\. Generate a new execution/
    )
  ).toBeVisible()

  await expect(
    suggestions(page)
  ).toHaveText([
    'java',
    'javascript',
  ])

  await generate(page)

  await expect(
    timeline(page)
  ).toHaveValue('0')

  await finish(page)

  await expect(
    suggestions(page)
  ).toHaveText(['python'])

  await restoreDefaults(page)

  await expect(
    queryInput(page)
  ).toHaveValue('ja')

  await expect(
    dictionaryInputs(page)
  ).toHaveCount(11)

  await expect(
    timeline(page)
  ).toHaveValue('0')
})

// ==========================================
// 27 - ALGORITHM SWITCHING
// ==========================================

test('27 - Switches between all four algorithms', async ({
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

  await expect(
    page.locator('.hash-visualizer')
  ).toBeVisible()

  await selectAlgorithm(page, 'Trie')

  await expect(
    visualizer(page)
  ).toBeVisible()

  await expect(
    treeNodes(page)
  ).toHaveCount(1)
})

// ==========================================
// 28-30 - RESPONSIVE AND RUNTIME TESTING
// ==========================================

const viewports = [
  {
    number: 28,
    name: 'Desktop',
    width: 1351,
    height: 900,
  },
  {
    number: 29,
    name: 'Tablet',
    width: 796,
    height: 1024,
  },
  {
    number: 30,
    name: 'Mobile',
    width: 390,
    height: 844,
  },
]

for (const viewport of viewports) {

  test(
    `${viewport.number} - ${viewport.name} responsive layout`,
    async ({ page }) => {

      const runtimeErrors: string[] = []

      page.on('pageerror', error => {
        runtimeErrors.push(error.message)
      })

      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      })

      await finish(page)

      await expect(
        visualizer(page)
      ).toBeVisible()

      await expect(
        suggestions(page)
      ).toHaveText([
        'java',
        'javascript',
      ])

      const dimensions = await page.evaluate(
        () => ({
          viewportWidth:
            document.documentElement.clientWidth,

          pageWidth:
            document.documentElement.scrollWidth,
        })
      )

      expect(
        dimensions.pageWidth
      ).toBeLessThanOrEqual(
        dimensions.viewportWidth + 2
      )

      const treeScroll = visualizer(page)
        .locator('.trie-tree-scroll')

      await expect(
        treeScroll
      ).toBeVisible()

      const treeDimensions =
        await treeScroll.evaluate(
          element => ({
            clientWidth: element.clientWidth,
            scrollWidth: element.scrollWidth,
          })
        )

      expect(
        treeDimensions.clientWidth
      ).toBeGreaterThan(0)

      expect(
        treeDimensions.scrollWidth
      ).toBeGreaterThanOrEqual(
        treeDimensions.clientWidth
      )

      await restoreDefaults(page)

      await expect(
        treeNodes(page)
      ).toHaveCount(1)

      await finish(page)

      await expect(
        resultStatus(page)
      ).toHaveText('Suggestions Found')

      expect(runtimeErrors).toEqual([])
    }
  )
}// ==========================================
// 31 - MAXIMUM CAPACITY BROWSER STRESS TEST
// ==========================================

test('31 - Maximum capacity Trie rendering', async ({
  page,
}) => {

  test.setTimeout(120000)

  const runtimeErrors: string[] = []

  page.on('pageerror', error => {
    runtimeErrors.push(error.message)
  })

  const alphabet =
    'abcdefghijklmnopqrstuvwxyz0123'

  const skills = Array.from(
    { length: 30 },
    (_, index) =>
      alphabet[index].repeat(80)
  )

  await configure(
    page,
    skills,
    skills[29],
    'Exact Search'
  )

  await expect(
    dictionaryInputs(page)
  ).toHaveCount(30)

  await finish(page)

  await expect(
    treeNodes(page)
  ).toHaveCount(2401)

  await expect(
    metric(page, 'Total Nodes')
  ).toHaveText('2401')

  await expect(
    metric(page, 'Stored Skills')
  ).toHaveText('30')

  await expect(
    statistic(page, 'Maximum Depth')
  ).toHaveText('80')

  await expect(
    resultStatus(page)
  ).toHaveText('Exact Skill Found')

  await expect(
    visualizer(page)
      .locator('.trie-tree-node-terminal')
  ).toHaveCount(30)

  // Verify backward navigation.

  await goToStep(page, 0)

  await expect(
    treeNodes(page)
  ).toHaveCount(1)

  // Verify forward navigation.

  await finish(page)

  await expect(
    treeNodes(page)
  ).toHaveCount(2401)

  // Verify that the interface recovers
  // after processing a large dataset.

  await restoreDefaults(page)

  await expect(
    dictionaryInputs(page)
  ).toHaveCount(11)

  await expect(
    treeNodes(page)
  ).toHaveCount(1)

  await finish(page)

  await expect(
    suggestions(page)
  ).toHaveText([
    'java',
    'javascript',
  ])

  expect(runtimeErrors).toEqual([])
})
