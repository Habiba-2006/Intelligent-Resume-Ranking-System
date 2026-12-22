import { describe, expect, it } from 'vitest'

import {
  ALGORITHM_COMPLEXITIES,
  GROWTH_FUNCTIONS,
  COMPLEXITY_VARIABLES,
  COMPLEXITY_NOTES,
  MIN_COMPLEXITY_INPUT,
  MAX_COMPLEXITY_INPUT,
  DEFAULT_COMPLEXITY_INPUT,
  DEFAULT_GRAPH_POINTS,
  validateComplexityInput,
  calculateGrowth,
  createGrowthPoint,
  generateGrowthSeries,
  calculateHashLoadFactor,
  formatGrowthValue,
} from '../../src/algorithms/complexity'

import type {
  GrowthFunctionId,
} from '../../src/algorithms/complexity'

// ==========================================
// 1. CONFIGURATION
// ==========================================

describe('Complexity configuration', () => {

  it('uses minimum input size 1', () => {
    expect(MIN_COMPLEXITY_INPUT).toBe(1)
  })

  it('uses maximum input size 1000', () => {
    expect(MAX_COMPLEXITY_INPUT).toBe(1000)
  })

  it('uses default input size 100', () => {
    expect(DEFAULT_COMPLEXITY_INPUT).toBe(100)
  })

  it('uses 100 default graph points', () => {
    expect(DEFAULT_GRAPH_POINTS).toBe(100)
  })

})

// ==========================================
// 2. INPUT VALIDATION
// ==========================================

describe('Complexity input validation', () => {

  it.each([
    1, 2, 10, 50, 100, 500, 999, 1000,
  ])('accepts valid input %s', value => {

    expect(() =>
      validateComplexityInput(value)
    ).not.toThrow()

  })

  it.each([
    0,
    -1,
    -100,
    1001,
    10000,
    1.5,
    99.99,
    NaN,
    Infinity,
    -Infinity,
    Number.MAX_SAFE_INTEGER,
  ])('rejects invalid input %s', value => {

    expect(() =>
      validateComplexityInput(value)
    ).toThrow()

  })

})

// ==========================================
// 3. CONSTANT GROWTH
// ==========================================

describe('Constant growth', () => {

  it.each([
    1, 2, 10, 50, 100, 500, 1000,
  ])('returns 1 for n = %s', n => {

    expect(
      calculateGrowth('constant', n)
    ).toBe(1)

  })

})

// ==========================================
// 4. LOGARITHMIC GROWTH
// ==========================================

describe('Logarithmic growth', () => {

  it.each([
    [1, 0],
    [2, 1],
    [4, 2],
    [8, 3],
    [16, 4],
    [32, 5],
    [64, 6],
    [128, 7],
    [256, 8],
    [512, 9],
  ])('calculates log2(%s)', (n, expected) => {

    expect(
      calculateGrowth('logarithmic', n)
    ).toBe(expected)

  })

  it('calculates non-power-of-two input', () => {

    expect(
      calculateGrowth('logarithmic', 100)
    ).toBeCloseTo(6.6438561898, 9)

  })

})

// ==========================================
// 5. LINEAR GROWTH
// ==========================================

describe('Linear growth', () => {

  it.each([
    1, 2, 10, 50, 100, 500, 1000,
  ])('returns n for input %s', n => {

    expect(
      calculateGrowth('linear', n)
    ).toBe(n)

  })

})

// ==========================================
// 6. LINEARITHMIC GROWTH
// ==========================================

describe('Linearithmic growth', () => {

  it.each([
    [1, 0],
    [2, 2],
    [4, 8],
    [8, 24],
    [16, 64],
    [32, 160],
    [64, 384],
    [128, 896],
    [256, 2048],
    [512, 4608],
  ])('calculates n log2 n for %s', (n, expected) => {

    expect(
      calculateGrowth('linearithmic', n)
    ).toBe(expected)

  })

  it('calculates growth for n = 100', () => {

    expect(
      calculateGrowth('linearithmic', 100)
    ).toBeCloseTo(664.3856189775, 8)

  })

})

// ==========================================
// 7. QUADRATIC GROWTH
// ==========================================

describe('Quadratic growth', () => {

  it.each([
    [1, 1],
    [2, 4],
    [5, 25],
    [10, 100],
    [50, 2500],
    [100, 10000],
    [500, 250000],
    [1000, 1000000],
  ])('calculates square of %s', (n, expected) => {

    expect(
      calculateGrowth('quadratic', n)
    ).toBe(expected)

  })

})

// ==========================================
// 8. GROWTH FUNCTION VALIDATION
// ==========================================

describe('Growth function validation', () => {

  it('rejects unknown growth function', () => {

    expect(() =>
      calculateGrowth(
        'unknown' as GrowthFunctionId,
        100
      )
    ).toThrow('Unknown growth function.')

  })

  it.each(
    GROWTH_FUNCTIONS.map(item => item.id)
  )('rejects invalid input for %s', id => {

    expect(() =>
      calculateGrowth(id, 0)
    ).toThrow()

    expect(() =>
      calculateGrowth(id, 1001)
    ).toThrow()

    expect(() =>
      calculateGrowth(id, NaN)
    ).toThrow()

  })

})

// ==========================================
// 9. INDIVIDUAL GRAPH POINTS
// ==========================================

describe('Individual growth points', () => {

  it('creates correct point for n = 1', () => {

    expect(createGrowthPoint(1)).toEqual({
      inputSize: 1,
      constant: 1,
      logarithmic: 0,
      linear: 1,
      linearithmic: 0,
      quadratic: 1,
    })

  })

  it('creates correct point for n = 16', () => {

    expect(createGrowthPoint(16)).toEqual({
      inputSize: 16,
      constant: 1,
      logarithmic: 4,
      linear: 16,
      linearithmic: 64,
      quadratic: 256,
    })

  })

  it('creates correct point for n = 1000', () => {

    const point = createGrowthPoint(1000)

    expect(point.inputSize).toBe(1000)
    expect(point.constant).toBe(1)
    expect(point.logarithmic)
      .toBeCloseTo(9.9657842847, 9)
    expect(point.linear).toBe(1000)
    expect(point.linearithmic)
      .toBeCloseTo(9965.784284662, 8)
    expect(point.quadratic).toBe(1000000)

  })

  it('returns independent objects', () => {

    const first = createGrowthPoint(10)
    const second = createGrowthPoint(10)

    first.constant = 999

    expect(second.constant).toBe(1)

  })

  it('rejects invalid input', () => {

    expect(() =>
      createGrowthPoint(0)
    ).toThrow()

  })

})

// ==========================================
// 10. GRAPH SERIES GENERATION
// ==========================================

describe('Growth series generation', () => {

  it('supports minimum input size', () => {

    expect(generateGrowthSeries(1))
      .toEqual([createGrowthPoint(1)])

  })

  it('creates 100 points by default', () => {

    expect(generateGrowthSeries(1000))
      .toHaveLength(100)

  })

  it('limits point count to input size', () => {

    expect(generateGrowthSeries(10))
      .toHaveLength(10)

  })

  it('supports two requested points', () => {

    const points = generateGrowthSeries(100, 2)

    expect(points).toEqual([
      createGrowthPoint(1),
      createGrowthPoint(100),
    ])

  })

  it('supports 1000 requested points', () => {

    expect(generateGrowthSeries(1000, 1000))
      .toHaveLength(1000)

  })

  it.each([
    2, 5, 10, 50, 100, 250, 500, 999, 1000,
  ])('preserves endpoints for n = %s', maximum => {

    const points = generateGrowthSeries(maximum)

    expect(points[0].inputSize).toBe(1)

    expect(
      points[points.length - 1].inputSize
    ).toBe(maximum)

  })

  it.each([
    10, 50, 100, 250, 500, 999, 1000,
  ])('produces unique ordered points for %s', maximum => {

    const points = generateGrowthSeries(maximum)

    const sizes = points.map(
      point => point.inputSize
    )

    expect(new Set(sizes).size)
      .toBe(sizes.length)

    expect(sizes).toEqual(
      [...sizes].sort((a, b) => a - b)
    )

    expect(
      sizes.every(Number.isSafeInteger)
    ).toBe(true)

  })

  it('produces mathematically correct points', () => {

    const points = generateGrowthSeries(1000)

    for (const point of points) {

      const n = point.inputSize

      expect(point.constant).toBe(1)

      expect(point.logarithmic)
        .toBeCloseTo(Math.log2(n), 10)

      expect(point.linear).toBe(n)

      expect(point.linearithmic)
        .toBeCloseTo(n * Math.log2(n), 10)

      expect(point.quadratic).toBe(n * n)

    }

  })

  it('returns independent series', () => {

    const first = generateGrowthSeries(10)
    const second = generateGrowthSeries(10)

    first[0].constant = 999

    expect(second[0].constant).toBe(1)

  })

  it.each([
    0, 1, -1, 1001, 2.5, NaN, Infinity,
  ])('rejects invalid point count %s', count => {

    expect(() =>
      generateGrowthSeries(100, count)
    ).toThrow()

  })

  it.each([
    0, -1, 1001, 1.5, NaN, Infinity,
  ])('rejects invalid maximum input %s', maximum => {

    expect(() =>
      generateGrowthSeries(maximum)
    ).toThrow()

  })

})

// ==========================================
// 11. HASH LOAD FACTOR
// ==========================================

describe('Hash load factor', () => {

  it.each([
    [0, 101, 0],
    [1, 101, 1 / 101],
    [50, 101, 50 / 101],
    [101, 101, 1],
    [202, 101, 2],
    [1000, 101, 1000 / 101],
    [50, 100, 0.5],
    [10, 1, 10],
  ])(
    'calculates load for %s keys and %s buckets',
    (keys, buckets, expected) => {

      expect(
        calculateHashLoadFactor(keys, buckets)
      ).toBeCloseTo(expected, 10)

    }
  )

  it('defaults to 101 buckets', () => {

    expect(calculateHashLoadFactor(101))
      .toBe(1)

  })

  it.each([
    -1, -100, 1.5, NaN, Infinity,
  ])('rejects invalid key count %s', keys => {

    expect(() =>
      calculateHashLoadFactor(keys)
    ).toThrow()

  })

  it.each([
    0, -1, 1.5, NaN, Infinity,
  ])('rejects invalid bucket count %s', buckets => {

    expect(() =>
      calculateHashLoadFactor(10, buckets)
    ).toThrow()

  })

})

// ==========================================
// 12. NUMBER FORMATTING
// ==========================================

describe('Growth value formatting', () => {

  it.each([
    [0, '0'],
    [1, '1'],
    [100, '100'],
    [1000, '1,000'],
    [1000000, '1,000,000'],
    [6.643856, '6.64'],
    [664.385618, '664.39'],
    [0.125, '0.13'],
    [9.999, '10'],
  ] as const)(
    'formats %s correctly',
    (value, expected) => {

      expect(formatGrowthValue(value))
        .toBe(expected)

    }
  )

  it.each([
    -1, -0.01, NaN, Infinity, -Infinity,
  ])('rejects invalid growth value %s', value => {

    expect(() =>
      formatGrowthValue(value)
    ).toThrow()

  })

})

// ==========================================
// 13. ALGORITHM METADATA
// ==========================================

describe('Algorithm complexity metadata', () => {

  it('contains exactly four algorithms', () => {

    expect(ALGORITHM_COMPLEXITIES)
      .toHaveLength(4)

  })

  it('contains the correct algorithm IDs', () => {

    expect(
      ALGORITHM_COMPLEXITIES.map(item => item.id)
    ).toEqual([
      'heap', 'merge', 'hash', 'trie',
    ])

  })

  it('contains the correct C++ source names', () => {

    expect(
      ALGORITHM_COMPLEXITIES.map(item => item.source)
    ).toEqual([
      'MaxHeap.h',
      'MergeSort.h',
      'HashTable.h',
      'Trie.h',
    ])

  })

  for (const algorithm of ALGORITHM_COMPLEXITIES) {

    describe(algorithm.name, () => {

      it('has complete summary information', () => {

        expect(algorithm.name.trim()).not.toBe('')
        expect(algorithm.category.trim()).not.toBe('')
        expect(algorithm.application.trim()).not.toBe('')
        expect(algorithm.primaryComplexity.trim()).not.toBe('')
        expect(algorithm.storageComplexity.trim()).not.toBe('')
        expect(algorithm.justification.trim()).not.toBe('')

      })

      it('has a valid hexadecimal color', () => {

        expect(algorithm.color)
          .toMatch(/^#[0-9a-f]{6}$/i)

      })

      it('contains operation complexities', () => {

        expect(algorithm.operations.length)
          .toBeGreaterThan(0)

        for (const operation of algorithm.operations) {

          expect(operation.name.trim()).not.toBe('')
          expect(operation.best.trim()).not.toBe('')
          expect(operation.average.trim()).not.toBe('')
          expect(operation.worst.trim()).not.toBe('')
          expect(operation.auxiliarySpace.trim()).not.toBe('')
          expect(operation.explanation.trim()).not.toBe('')

        }

      })

      it('contains unique operation names', () => {

        const names = algorithm.operations.map(
          operation => operation.name
        )

        expect(new Set(names).size)
          .toBe(names.length)

      })

      it('contains advantages and limitations', () => {

        expect(algorithm.advantages.length)
          .toBeGreaterThan(0)

        expect(algorithm.limitations.length)
          .toBeGreaterThan(0)

      })

    })

  }

  it('documents sequential heap construction', () => {

    const heap = ALGORITHM_COMPLEXITIES.find(
      item => item.id === 'heap'
    )!

    const build = heap.operations.find(
      operation =>
        operation.name ===
        'Build using sequential insertion'
    )!

    expect(build.worst).toBe('O(n log n)')

  })

  it('documents merge sort tight complexity', () => {

    const merge = ALGORITHM_COMPLEXITIES.find(
      item => item.id === 'merge'
    )!

    const sort = merge.operations.find(
      operation =>
        operation.name === 'Complete sorting'
    )!

    expect(sort.best).toBe('Θ(n log n)')
    expect(sort.average).toBe('Θ(n log n)')
    expect(sort.worst).toBe('Θ(n log n)')

  })

  it('documents fixed hash bucket count', () => {

    const hash = ALGORITHM_COMPLEXITIES.find(
      item => item.id === 'hash'
    )!

    expect(hash.limitations.join(' '))
      .toContain('101')

  })

  it('documents Trie child pointer allocation', () => {

    const trie = ALGORITHM_COMPLEXITIES.find(
      item => item.id === 'trie'
    )!

    expect(trie.limitations.join(' '))
      .toContain('128')

  })

  it('distinguishes autocomplete from production ranking', () => {

    const trie = ALGORITHM_COMPLEXITIES.find(
      item => item.id === 'trie'
    )!

    expect(trie.justification)
      .toContain('not currently used in production ranking')

  })

})

// ==========================================
// 14. EDUCATIONAL REFERENCE
// ==========================================

describe('Complexity educational reference', () => {

  it('contains five growth functions', () => {

    expect(GROWTH_FUNCTIONS).toHaveLength(5)

  })

  it('contains unique growth function IDs', () => {

    const ids = GROWTH_FUNCTIONS.map(
      item => item.id
    )

    expect(new Set(ids).size).toBe(ids.length)

  })

  it('contains complete growth descriptions', () => {

    for (const item of GROWTH_FUNCTIONS) {

      expect(item.name.trim()).not.toBe('')
      expect(item.notation.trim()).not.toBe('')
      expect(item.description.trim()).not.toBe('')
      expect(item.color).toMatch(/^#[0-9a-f]{6}$/i)

    }

  })

  it('contains 15 mathematical variables', () => {

    expect(COMPLEXITY_VARIABLES).toHaveLength(15)

  })

  it('contains unique variable symbols', () => {

    const symbols = COMPLEXITY_VARIABLES.map(
      item => item.symbol
    )

    expect(new Set(symbols).size)
      .toBe(symbols.length)

  })

  it('contains complete variable definitions', () => {

    for (const variable of COMPLEXITY_VARIABLES) {

      expect(variable.symbol.trim()).not.toBe('')
      expect(variable.definition.trim()).not.toBe('')

    }

  })

  it('contains 11 implementation notes', () => {

    expect(COMPLEXITY_NOTES).toHaveLength(11)

  })

  it('distinguishes theoretical growth from benchmarks', () => {

    expect(COMPLEXITY_NOTES.join(' '))
      .toContain('rather than measured execution times')

  })

})

// ==========================================
// 15. EXHAUSTIVE MATHEMATICAL VERIFICATION
// ==========================================

describe('Exhaustive mathematical verification', () => {

  it('calculates all five functions for every supported input', () => {

    for (let n = 1; n <= 1000; n++) {

      const point = createGrowthPoint(n)

      expect(point.constant).toBe(1)

      expect(point.logarithmic)
        .toBeCloseTo(Math.log2(n), 10)

      expect(point.linear).toBe(n)

      expect(point.linearithmic)
        .toBeCloseTo(n * Math.log2(n), 10)

      expect(point.quadratic).toBe(n * n)

    }

  })

  it.each(
    GROWTH_FUNCTIONS.map(item => item.id)
  )('verifies non-decreasing growth for %s', id => {

    let previous = calculateGrowth(id, 1)

    for (let n = 2; n <= 1000; n++) {

      const current = calculateGrowth(id, n)

      expect(Number.isFinite(current)).toBe(true)

      expect(current)
        .toBeGreaterThanOrEqual(previous)

      previous = current

    }

  })

  it('verifies growth ordering for n >= 2', () => {

    for (let n = 2; n <= 1000; n++) {

      const point = createGrowthPoint(n)

      expect(point.constant)
        .toBeLessThanOrEqual(point.logarithmic)

      expect(point.logarithmic)
        .toBeLessThanOrEqual(point.linear)

      expect(point.linear)
        .toBeLessThanOrEqual(point.linearithmic)

      expect(point.linearithmic)
        .toBeLessThanOrEqual(point.quadratic)

    }

  })

  it('verifies quadratic growth when input doubles', () => {

    for (let n = 1; n <= 500; n++) {

      expect(calculateGrowth('quadratic', n * 2))
        .toBe(4 * calculateGrowth('quadratic', n))

    }

  })

  it('verifies logarithmic growth when input doubles', () => {

    for (let n = 1; n <= 500; n++) {

      expect(calculateGrowth('logarithmic', n * 2))
        .toBeCloseTo(
          calculateGrowth('logarithmic', n) + 1,
          10
        )

    }

  })

})