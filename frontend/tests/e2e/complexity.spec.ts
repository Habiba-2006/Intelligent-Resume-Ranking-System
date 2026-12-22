import {
  test,
  expect,
} from '@playwright/test'

import type {
  Page,
} from '@playwright/test'

// ==========================================
// TEST HELPERS
// ==========================================

function panel(page: Page) {
  return page.getByRole('region', {
    name: 'Algorithm complexity analysis',
    exact: true,
  })
}

function graph(page: Page) {
  return panel(page).getByRole('region', {
    name: 'Theoretical complexity growth graph',
    exact: true,
  })
}

function slider(page: Page) {
  return graph(page).getByRole('slider', {
    name: 'Input Size (n)',
    exact: true,
  })
}

function curves(page: Page) {
  return graph(page).locator(
    '.complexity-growth-curve'
  )
}

function growthValue(
  page: Page,
  id: string
) {
  return graph(page).locator(
    `.complexity-growth-value[data-function="${id}"]`
  )
}

function algorithmButton(
  page: Page,
  name: string
) {
  return panel(page)
    .locator('.complexity-summary-card')
    .filter({ hasText: name })
}

function details(
  page: Page,
  name: string
) {
  return panel(page).getByRole('region', {
    name: `${name} complexity details`,
    exact: true,
  })
}

function legendButton(
  page: Page,
  notation: string
) {
  return graph(page)
    .getByRole('group', {
      name: 'Visible complexity functions',
    })
    .getByRole('button', {
      name: notation,
      exact: true,
    })
}

async function setInput(
  page: Page,
  value: number
) {
  await slider(page).fill(String(value))
}

async function resetGraph(page: Page) {

  await graph(page).getByRole('button', {
    name: 'Reset Graph',
    exact: true,
  }).click()

}

async function openExplorer(page: Page) {

  await page.goto('/')

  await page.getByText('DSA Explorer', {
    exact: true,
  }).first().click()

  await expect(panel(page)).toBeVisible()

}

// ==========================================
// TEST INITIALIZATION
// ==========================================

test.beforeEach(async ({ page }) => {

  await openExplorer(page)

})

// ==========================================
// 01 - PANEL INITIALIZATION
// ==========================================

test('01 - Complexity panel renders', async ({
  page,
}) => {

  await expect(
    panel(page).getByRole('heading', {
      name: 'Algorithm Complexity Analysis',
      exact: true,
    })
  ).toBeVisible()

  await expect(
    panel(page).locator('.complexity-summary-card')
  ).toHaveCount(4)

})

// ==========================================
// 02 - DEFAULT ALGORITHM
// ==========================================

test('02 - Max Heap selected by default', async ({
  page,
}) => {

  await expect(
    algorithmButton(page, 'Max Heap')
  ).toHaveAttribute('aria-pressed', 'true')

  await expect(
    details(page, 'Max Heap')
  ).toBeVisible()

})

// ==========================================
// 03 - HEAP COMPLEXITY
// ==========================================

test('03 - Heap operation complexities', async ({
  page,
}) => {

  const section = details(page, 'Max Heap')

  await expect(
    section.getByRole('table')
      .locator('tbody tr')
  ).toHaveCount(5)

  await expect(section)
    .toContainText('Build using sequential insertion')

  await expect(section)
    .toContainText('O(n log n)')

  await expect(section)
    .toContainText('O(k log n)')

})

// ==========================================
// 04 - MERGE SORT
// ==========================================

test('04 - Merge Sort complexity selection', async ({
  page,
}) => {

  await algorithmButton(
    page,
    'Merge Sort'
  ).click()

  const section = details(page, 'Merge Sort')

  await expect(section).toBeVisible()

  await expect(
    section.getByRole('table')
      .locator('tbody tr')
  ).toHaveCount(3)

  await expect(section)
    .toContainText('Θ(n log n)')

  await expect(
    algorithmButton(page, 'Max Heap')
  ).toHaveAttribute('aria-pressed', 'false')

})

// ==========================================
// 05 - HASH TABLE
// ==========================================

test('05 - Hash Table complexity selection', async ({
  page,
}) => {

  await algorithmButton(
    page,
    'Hash Table'
  ).click()

  const section = details(page, 'Hash Table')

  await expect(section).toBeVisible()

  await expect(
    section.getByRole('table')
      .locator('tbody tr')
  ).toHaveCount(3)

  await expect(section)
    .toContainText('101 fixed buckets')

  await expect(section)
    .toContainText('O(L(1 + α))')

})

// ==========================================
// 06 - TRIE
// ==========================================

test('06 - Trie complexity selection', async ({
  page,
}) => {

  await algorithmButton(page, 'Trie').click()

  const section = details(page, 'Trie')

  await expect(section).toBeVisible()

  await expect(
    section.getByRole('table')
      .locator('tbody tr')
  ).toHaveCount(4)

  await expect(section)
    .toContainText('Autocomplete')

  await expect(section)
    .toContainText('128 child pointers')

  await expect(section)
    .toContainText(
      'not currently used in production ranking'
    )

})

// ==========================================
// 07 - ALGORITHM SELECTION STATE
// ==========================================

test('07 - Only one complexity card selected', async ({
  page,
}) => {

  for (const name of [
    'Max Heap',
    'Merge Sort',
    'Hash Table',
    'Trie',
  ]) {

    await algorithmButton(page, name).click()

    await expect(
      panel(page).locator(
        '.complexity-summary-card[aria-pressed="true"]'
      )
    ).toHaveCount(1)

    await expect(
      algorithmButton(page, name)
    ).toHaveAttribute('aria-pressed', 'true')

  }

})

// ==========================================
// 08 - GRAPH INITIALIZATION
// ==========================================

test('08 - Graph default configuration', async ({
  page,
}) => {

  await expect(slider(page)).toHaveValue('100')

  await expect(curves(page)).toHaveCount(5)

  await expect(
    graph(page).getByRole('button', {
      name: 'Logarithmic',
      exact: true,
    })
  ).toHaveAttribute('aria-pressed', 'true')

})

// ==========================================
// 09 - DEFAULT GROWTH VALUES
// ==========================================

test('09 - Default mathematical values', async ({
  page,
}) => {

  await expect(
    growthValue(page, 'constant')
  ).toHaveText('1')

  await expect(
    growthValue(page, 'logarithmic')
  ).toHaveText('6.64')

  await expect(
    growthValue(page, 'linear')
  ).toHaveText('100')

  await expect(
    growthValue(page, 'linearithmic')
  ).toHaveText('664.39')

  await expect(
    growthValue(page, 'quadratic')
  ).toHaveText('10,000')

})

// ==========================================
// 10 - MINIMUM INPUT
// ==========================================

test('10 - Minimum input size', async ({
  page,
}) => {

  await setInput(page, 1)

  await expect(slider(page)).toHaveValue('1')

  await expect(
    growthValue(page, 'constant')
  ).toHaveText('1')

  await expect(
    growthValue(page, 'logarithmic')
  ).toHaveText('0')

  await expect(
    growthValue(page, 'linear')
  ).toHaveText('1')

  await expect(
    growthValue(page, 'linearithmic')
  ).toHaveText('0')

  await expect(
    growthValue(page, 'quadratic')
  ).toHaveText('1')

})

// ==========================================
// 11 - MAXIMUM INPUT
// ==========================================

test('11 - Maximum input size', async ({
  page,
}) => {

  await setInput(page, 1000)

  await expect(slider(page)).toHaveValue('1000')

  await expect(
    growthValue(page, 'logarithmic')
  ).toHaveText('9.97')

  await expect(
    growthValue(page, 'linear')
  ).toHaveText('1,000')

  await expect(
    growthValue(page, 'linearithmic')
  ).toHaveText('9,965.78')

  await expect(
    growthValue(page, 'quadratic')
  ).toHaveText('1,000,000')

})

// ==========================================
// 12 - PRESET BUTTONS
// ==========================================

test('12 - All input presets work', async ({
  page,
}) => {

  for (const value of [
    10, 50, 100, 500, 1000,
  ]) {

    const label = value.toLocaleString('en-US')

    const button = graph(page)
      .locator('.complexity-presets')
      .getByRole('button', {
        name: label,
        exact: true,
      })

    await button.click()

    await expect(slider(page))
      .toHaveValue(String(value))

    await expect(button)
      .toHaveAttribute('aria-pressed', 'true')

    await expect(
      growthValue(page, 'quadratic')
    ).toHaveText(
      (value * value).toLocaleString('en-US')
    )

  }

})

// ==========================================
// 13 - SLIDER INTERACTION
// ==========================================

test('13 - Custom slider input updates values', async ({
  page,
}) => {

  await setInput(page, 64)

  await expect(
    growthValue(page, 'logarithmic')
  ).toHaveText('6')

  await expect(
    growthValue(page, 'linear')
  ).toHaveText('64')

  await expect(
    growthValue(page, 'linearithmic')
  ).toHaveText('384')

  await expect(
    growthValue(page, 'quadratic')
  ).toHaveText('4,096')

})

// ==========================================
// 14 - LINEAR SCALE
// ==========================================

test('14 - Linear graph scale', async ({
  page,
}) => {

  await graph(page).getByRole('button', {
    name: 'Linear',
    exact: true,
  }).click()

  await expect(
    graph(page).getByRole('button', {
      name: 'Linear',
      exact: true,
    })
  ).toHaveAttribute('aria-pressed', 'true')

  await expect(
    graph(page).getByRole('img')
  ).toHaveAttribute(
    'aria-label',
    /using linear scaling/
  )

})

// ==========================================
// 15 - LOGARITHMIC SCALE
// ==========================================

test('15 - Logarithmic graph scale', async ({
  page,
}) => {

  await graph(page).getByRole('button', {
    name: 'Linear',
    exact: true,
  }).click()

  await graph(page).getByRole('button', {
    name: 'Logarithmic',
    exact: true,
  }).click()

  await expect(
    graph(page).getByRole('img')
  ).toHaveAttribute(
    'aria-label',
    /using logarithmic scaling/
  )

})

// ==========================================
// 16 - SCALE DOES NOT CHANGE VALUES
// ==========================================

test('16 - Scale preserves mathematical values', async ({
  page,
}) => {

  await setInput(page, 500)

  const before = await graph(page)
    .locator('.complexity-growth-value')
    .allTextContents()

  await graph(page).getByRole('button', {
    name: 'Linear',
    exact: true,
  }).click()

  const after = await graph(page)
    .locator('.complexity-growth-value')
    .allTextContents()

  expect(after).toEqual(before)

})

// ==========================================
// 17 - HIDE CURVE
// ==========================================

test('17 - Hide individual curve', async ({
  page,
}) => {

  await legendButton(page, 'O(n²)').click()

  await expect(curves(page)).toHaveCount(4)

  await expect(
    graph(page).locator(
      '.complexity-growth-curve[data-function="quadratic"]'
    )
  ).toHaveCount(0)

  await expect(
    legendButton(page, 'O(n²)')
  ).toHaveAttribute('aria-pressed', 'false')

})

// ==========================================
// 18 - RESTORE CURVE
// ==========================================

test('18 - Restore hidden curve', async ({
  page,
}) => {

  const button = legendButton(page, 'O(n²)')

  await button.click()
  await button.click()

  await expect(curves(page)).toHaveCount(5)

  await expect(button)
    .toHaveAttribute('aria-pressed', 'true')

})

// ==========================================
// 19 - MINIMUM ONE VISIBLE CURVE
// ==========================================

test('19 - Prevent hiding every curve', async ({
  page,
}) => {

  for (const notation of [
    'O(1)',
    'O(log n)',
    'O(n)',
    'O(n log n)',
  ]) {

    await legendButton(page, notation).click()

  }

  await expect(curves(page)).toHaveCount(1)

  await expect(
    legendButton(page, 'O(n²)')
  ).toBeDisabled()

})

// ==========================================
// 20 - HIDDEN VALUES REMAIN AVAILABLE
// ==========================================

test('20 - Hidden curve retains calculated value', async ({
  page,
}) => {

  await legendButton(page, 'O(n²)').click()

  await setInput(page, 50)

  await expect(
    growthValue(page, 'quadratic')
  ).toHaveText('2,500')

  await expect(
    graph(page).locator(
      '.complexity-growth-hidden'
    )
  ).toHaveCount(1)

})

// ==========================================
// 21 - RESET GRAPH
// ==========================================

test('21 - Reset restores all defaults', async ({
  page,
}) => {

  await setInput(page, 1000)

  await legendButton(page, 'O(n²)').click()

  await graph(page).getByRole('button', {
    name: 'Linear',
    exact: true,
  }).click()

  await resetGraph(page)

  await expect(slider(page)).toHaveValue('100')

  await expect(curves(page)).toHaveCount(5)

  await expect(
    graph(page).getByRole('button', {
      name: 'Logarithmic',
      exact: true,
    })
  ).toHaveAttribute('aria-pressed', 'true')

  await expect(
    growthValue(page, 'quadratic')
  ).toHaveText('10,000')

})

// ==========================================
// 22 - VALID SVG COORDINATES
// ==========================================

test('22 - Graph paths remain valid at boundaries', async ({
  page,
}) => {

  for (const value of [1, 2, 100, 1000]) {

    await setInput(page, value)

    for (const scale of [
      'Linear',
      'Logarithmic',
    ]) {

      await graph(page).getByRole('button', {
        name: scale,
        exact: true,
      }).click()

      const paths = await curves(page).evaluateAll(
        elements => elements.map(
          element => element.getAttribute('d') ?? ''
        )
      )

      expect(paths).toHaveLength(5)

      for (const path of paths) {

        expect(path).toMatch(/^M /)

        expect(path)
          .not.toMatch(/NaN|Infinity|undefined/)

      }

    }

  }

})

// ==========================================
// 23 - INDEPENDENT GRAPH STATE
// ==========================================

test('23 - Complexity selection preserves graph state', async ({
  page,
}) => {

  await setInput(page, 500)

  await legendButton(page, 'O(n²)').click()

  await algorithmButton(page, 'Trie').click()

  await expect(slider(page)).toHaveValue('500')

  await expect(curves(page)).toHaveCount(4)

})

// ==========================================
// 24 - ALGORITHM WORKFLOW
// ==========================================

test('24 - Algorithm application workflow', async ({
  page,
}) => {

  const workflow = panel(page).getByRole(
    'region',
    {
      name: 'Algorithm application workflow',
      exact: true,
    }
  )

  await expect(
    workflow.locator('.complexity-workflow-card')
  ).toHaveCount(4)

  await expect(
    workflow.locator(
      '.complexity-workflow-algorithm'
    )
  ).toHaveText([
    'Trie',
    'Hash Table',
    'Merge Sort',
    'Max Heap',
  ])

  await expect(workflow)
    .toContainText('Ranking consistency')

})

// ==========================================
// 25 - COMPLEXITY NOTATION
// ==========================================

test('25 - Educational notation reference', async ({
  page,
}) => {

  const reference = panel(page).getByRole(
    'region',
    {
      name: 'Complexity notation reference',
      exact: true,
    }
  )

  await expect(
    reference.locator('.complexity-notation-card')
  ).toHaveCount(3)

  await expect(reference)
    .toContainText('Big-Omega')

  await expect(reference)
    .toContainText('Big-Theta')

  await expect(reference)
    .toContainText('Auxiliary Space')

})

// ==========================================
// 26 - VARIABLE DEFINITIONS
// ==========================================

test('26 - Expand and collapse variable definitions', async ({
  page,
}) => {

  const expandable = panel(page)
    .locator('details')
    .filter({
      hasText: 'Mathematical Variables and Symbols',
    })

  const summary = expandable.locator('summary')

  await expect(
    expandable.locator('.complexity-variable-grid')
  ).toBeHidden()

  await summary.click()

  await expect(
    expandable.locator('.complexity-variable-grid')
  ).toBeVisible()

  await expect(
    expandable.locator('.complexity-variable-item')
  ).toHaveCount(15)

  await summary.click()

  await expect(
    expandable.locator('.complexity-variable-grid')
  ).toBeHidden()

})

// ==========================================
// 27 - IMPLEMENTATION NOTES
// ==========================================

test('27 - Expand implementation notes', async ({
  page,
}) => {

  const expandable = panel(page)
    .locator('details')
    .filter({
      hasText: 'Implementation Assumptions and Notes',
    })

  await expandable.locator('summary').click()

  await expect(
    expandable.locator('.complexity-notes-list')
  ).toBeVisible()

  await expect(
    expandable.locator('.complexity-notes-list li')
  ).toHaveCount(11)

})

// ==========================================
// 28 - THEORETICAL DISCLAIMER
// ==========================================

test('28 - Theoretical comparison disclaimer', async ({
  page,
}) => {

  await expect(
    graph(page).locator('.complexity-graph-notice')
  ).toContainText(
    'Theoretical comparison, not a benchmark'
  )

  await expect(
    panel(page).locator('.complexity-final-notice')
  ).toContainText('database operations')

})

// ==========================================
// 29 - KEYBOARD INTERACTION
// ==========================================

test('29 - Keyboard accessible controls', async ({
  page,
}) => {

  const button = algorithmButton(page, 'Trie')

  await button.focus()

  await expect(button).toBeFocused()

  await button.press('Enter')

  await expect(
    details(page, 'Trie')
  ).toBeVisible()

  await slider(page).focus()

  await slider(page).press('Home')

  await expect(slider(page)).toHaveValue('1')

  await slider(page).press('End')

  await expect(slider(page)).toHaveValue('1000')

})

// ==========================================
// 30 - DESKTOP RESPONSIVENESS
// ==========================================

test('30 - Desktop responsive layout', async ({
  page,
}) => {

  await page.setViewportSize({
    width: 1351,
    height: 900,
  })

  await expect(
    panel(page).locator('.complexity-summary-grid')
  ).toBeVisible()

  const columns = await panel(page)
    .locator('.complexity-summary-grid')
    .evaluate(element =>
      getComputedStyle(element)
        .gridTemplateColumns.split(' ').length
    )

  expect(columns).toBe(4)

})

// ==========================================
// 31 - TABLET RESPONSIVENESS
// ==========================================

test('31 - Tablet responsive layout', async ({
  page,
}) => {

  await page.setViewportSize({
    width: 796,
    height: 1024,
  })

  const columns = await panel(page)
    .locator('.complexity-summary-grid')
    .evaluate(element =>
      getComputedStyle(element)
        .gridTemplateColumns.split(' ').length
    )

  expect(columns).toBe(2)

  await algorithmButton(page, 'Hash Table').click()

  await expect(
    details(page, 'Hash Table')
  ).toBeVisible()

})

// ==========================================
// 32 - MOBILE RESPONSIVENESS
// ==========================================

test('32 - Mobile responsive layout', async ({
  page,
}) => {

  await page.setViewportSize({
    width: 390,
    height: 844,
  })

  const columns = await panel(page)
    .locator('.complexity-summary-grid')
    .evaluate(element =>
      getComputedStyle(element)
        .gridTemplateColumns.split(' ').length
    )

  expect(columns).toBe(1)

  await setInput(page, 500)

  await expect(
    growthValue(page, 'quadratic')
  ).toHaveText('250,000')

  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
  }))

  expect(dimensions.document)
    .toBeLessThanOrEqual(dimensions.viewport + 1)

})

// ==========================================
// 33 - INTERNAL SCROLL CONTAINERS
// ==========================================

test('33 - Mobile graph and table scroll internally', async ({
  page,
}) => {

  await page.setViewportSize({
    width: 390,
    height: 844,
  })

  for (const selector of [
    '.complexity-table-scroll',
    '.complexity-chart-scroll',
  ]) {

    const container = panel(page).locator(selector)

    const dimensions = await container.evaluate(
      element => ({
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        overflowX: getComputedStyle(element).overflowX,
      })
    )

    expect(dimensions.scrollWidth)
      .toBeGreaterThan(dimensions.clientWidth)

    expect(dimensions.overflowX).toBe('auto')

  }

})

// ==========================================
// 34 - VISUALIZER INTEGRATION
// ==========================================

test('34 - All visualizers coexist with complexity panel', async ({
  page,
}) => {

  const algorithms = [
    {
      name: 'Max Heap',
      selector: '.heap-visualizer',
    },
    {
      name: 'Merge Sort',
      selector: '.merge-visualizer',
    },
    {
      name: 'Hash Table',
      selector: '.hash-visualizer',
    },
    {
      name: 'Trie',
      selector: '.trie-visualizer',
    },
  ]

  for (const algorithm of algorithms) {

    await page.getByRole('button')
      .filter({
        has: page.getByText(algorithm.name, {
          exact: true,
        }),
      })
      .first()
      .click()

    await expect(
      page.getByRole('region', {
        name: 'Algorithm playback controls',
        exact: true,
      })
    ).toBeVisible()

    await expect(panel(page)).toBeVisible()

  }

})

// ==========================================
// 35 - RUNTIME STABILITY
// ==========================================

test('35 - No runtime errors during interaction', async ({
  page,
}) => {

  const runtimeErrors: string[] = []

  page.on('pageerror', error => {
    runtimeErrors.push(error.message)
  })

  await page.reload()

  await page.getByText('DSA Explorer', {
    exact: true,
  }).first().click()

  await expect(panel(page)).toBeVisible()

  for (const name of [
    'Merge Sort',
    'Hash Table',
    'Trie',
    'Max Heap',
  ]) {

    await algorithmButton(page, name).click()

  }

  for (const value of [
    1, 10, 100, 500, 1000,
  ]) {

    await setInput(page, value)

  }

  await legendButton(page, 'O(n²)').click()

  await graph(page).getByRole('button', {
    name: 'Linear',
    exact: true,
  }).click()

  await resetGraph(page)

  expect(runtimeErrors).toEqual([])

})
