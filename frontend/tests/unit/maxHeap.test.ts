import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  generateHeapTrace,
  DEFAULT_HEAP_CANDIDATES,
} from '../../src/algorithms/maxHeap'

import type {
  DSACandidate,
} from '../../src/algorithms/types'

// ==========================================
// TEST HELPERS
// ==========================================

function makeCandidates(
  scores: number[]
): DSACandidate[] {
  return scores.map((score, index) => ({
    id: index + 1,
    name: `Candidate ${index + 1}`,
    score,
  }))
}

function expectedRanking(
  candidates: DSACandidate[]
) {
  return [...candidates].sort(
    (a, b) =>
      b.score - a.score || a.id - b.id
  )
}

function isValidHeap(
  heap: DSACandidate[]
): boolean {
  for (let i = 1; i < heap.length; i++) {
    const parent = Math.floor((i - 1) / 2)

    const child = heap[i]
    const ancestor = heap[parent]

    if (child.score > ancestor.score) {
      return false
    }

    if (
      child.score === ancestor.score &&
      child.id < ancestor.id
    ) {
      return false
    }
  }

  return true
}

// ==========================================
// DEFAULT DATASET
// ==========================================

describe('Default Max Heap dataset', () => {
  const trace = generateHeapTrace(
    DEFAULT_HEAP_CANDIDATES,
    3
  )

  it('selects correct candidate IDs', () => {
    expect(
      trace.topCandidates.map(c => c.id)
    ).toEqual([2, 5, 4])
  })

  it('selects correct candidate names', () => {
    expect(
      trace.topCandidates.map(c => c.name)
    ).toEqual(['Ahmed', 'Fatima', 'Ali'])
  })

  it('selects correct scores', () => {
    expect(
      trace.topCandidates.map(c => c.score)
    ).toEqual([95, 90, 85])
  })

  it('leaves four candidates', () => {
    expect(trace.remainingHeap).toHaveLength(4)
  })

  it('preserves final heap property', () => {
    expect(
      isValidHeap(trace.remainingHeap)
    ).toBe(true)
  })

  it('records seven insertions', () => {
    expect(trace.counters.insertions).toBe(7)
  })

  it('records three extractions', () => {
    expect(trace.counters.extractions).toBe(3)
  })

  it('starts with an empty heap', () => {
    expect(trace.steps[0].heap).toEqual([])
  })

  it('ends with complete phase', () => {
    expect(
      trace.steps.at(-1)?.phase
    ).toBe('complete')
  })
})

// ==========================================
// CUSTOM DATASETS
// ==========================================

describe('Custom candidate datasets', () => {
  const datasets = [
    {
      name: 'Equal scores',
      scores: [80, 80, 80, 80, 80, 80, 80],
    },
    {
      name: 'Ascending scores',
      scores: [10, 20, 30, 40, 50, 60, 70],
    },
    {
      name: 'Descending scores',
      scores: [100, 90, 80, 70, 60, 50, 40],
    },
    {
      name: 'Mixed scores',
      scores: [45, 90, 20, 85, 65, 99, 50],
    },
    {
      name: 'Decimal scores',
      scores: [80.5, 80.55, 80.51, 99.99],
    },
    {
      name: 'All zero scores',
      scores: [0, 0, 0, 0],
    },
    {
      name: 'All maximum scores',
      scores: [100, 100, 100, 100],
    },
    {
      name: 'Boundary scores',
      scores: [0, 100, 0, 100, 50],
    },
    {
      name: 'Maximum UI dataset',
      scores: [
        10, 20, 30, 40, 50,
        60, 70, 80, 90, 100,
        95, 85, 75, 65, 55,
      ],
    },
  ]

  for (const dataset of datasets) {
    it(`${dataset.name}: correct ranking`, () => {
      const candidates = makeCandidates(
        dataset.scores
      )

      const trace = generateHeapTrace(
        candidates,
        candidates.length
      )

      expect(trace.topCandidates).toEqual(
        expectedRanking(candidates)
      )
    })

    it(`${dataset.name}: valid remaining heap`, () => {
      const candidates = makeCandidates(
        dataset.scores
      )

      const trace = generateHeapTrace(
        candidates,
        2
      )

      expect(
        isValidHeap(trace.remainingHeap)
      ).toBe(true)
    })
  }

  it('uses smaller ID for equal scores', () => {
    const candidates = [
      { id: 9, name: 'A', score: 80 },
      { id: 3, name: 'B', score: 80 },
      { id: 1, name: 'C', score: 80 },
    ]

    const trace = generateHeapTrace(
      candidates,
      3
    )

    expect(
      trace.topCandidates.map(c => c.id)
    ).toEqual([1, 3, 9])
  })

  it('requires no construction swaps for descending scores', () => {
    const trace = generateHeapTrace(
      makeCandidates([100, 90, 80, 70, 60]),
      0
    )

    expect(trace.counters.swaps).toBe(0)
  })
})

// ==========================================
// EDGE CASES
// ==========================================

describe('Max Heap edge cases', () => {
  it('handles Top K equal to zero', () => {
    const trace = generateHeapTrace(
      DEFAULT_HEAP_CANDIDATES,
      0
    )

    expect(trace.topCandidates).toHaveLength(0)
    expect(trace.remainingHeap).toHaveLength(7)
  })

  it('handles Top K exceeding dataset size', () => {
    const trace = generateHeapTrace(
      DEFAULT_HEAP_CANDIDATES,
      20
    )

    expect(trace.topCandidates).toHaveLength(7)
    expect(trace.remainingHeap).toHaveLength(0)
  })

  it('handles Top K equal to dataset size', () => {
    const trace = generateHeapTrace(
      DEFAULT_HEAP_CANDIDATES,
      7
    )

    expect(trace.topCandidates).toHaveLength(7)
    expect(trace.remainingHeap).toHaveLength(0)
  })

  it('handles empty dataset', () => {
    const trace = generateHeapTrace([], 3)

    expect(trace.topCandidates).toEqual([])
    expect(trace.remainingHeap).toEqual([])
    expect(trace.counters.comparisons).toBe(0)
  })

  it('handles empty dataset with zero Top K', () => {
    const trace = generateHeapTrace([], 0)

    expect(trace.topCandidates).toEqual([])
    expect(trace.remainingHeap).toEqual([])
  })

  it('handles a single candidate', () => {
    const trace = generateHeapTrace(
      makeCandidates([75]),
      3
    )

    expect(trace.topCandidates).toHaveLength(1)
    expect(trace.remainingHeap).toHaveLength(0)
    expect(trace.counters.comparisons).toBe(0)
    expect(trace.counters.swaps).toBe(0)
  })

  it('accepts zero score', () => {
    expect(
      generateHeapTrace(
        makeCandidates([0]),
        1
      ).topCandidates[0].score
    ).toBe(0)
  })

  it('accepts maximum score', () => {
    expect(
      generateHeapTrace(
        makeCandidates([100]),
        1
      ).topCandidates[0].score
    ).toBe(100)
  })
})

// ==========================================
// INPUT VALIDATION
// ==========================================

describe('Max Heap input validation', () => {
  const invalidScores = [
    -1,
    -100,
    101,
    150,
    NaN,
    Infinity,
    -Infinity,
  ]

  for (const score of invalidScores) {
    it(`rejects invalid score ${score}`, () => {
      expect(() =>
        generateHeapTrace(
          makeCandidates([score]),
          1
        )
      ).toThrow()
    })
  }

  const invalidTopK = [
    -1,
    -5,
    2.5,
    NaN,
    Infinity,
    -Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ]

  for (const topK of invalidTopK) {
    it(`rejects invalid Top K ${topK}`, () => {
      expect(() =>
        generateHeapTrace(
          DEFAULT_HEAP_CANDIDATES,
          topK
        )
      ).toThrow()
    })
  }

  const invalidIds = [
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ]

  for (const id of invalidIds) {
    it(`rejects invalid ID ${id}`, () => {
      expect(() =>
        generateHeapTrace(
          [{ id, name: 'Test', score: 80 }],
          1
        )
      ).toThrow()
    })
  }

  it('rejects duplicate IDs', () => {
    expect(() =>
      generateHeapTrace(
        [
          { id: 1, name: 'A', score: 80 },
          { id: 1, name: 'B', score: 90 },
        ],
        2
      )
    ).toThrow()
  })

  it('rejects empty names', () => {
    expect(() =>
      generateHeapTrace(
        [{ id: 1, name: '', score: 80 }],
        1
      )
    ).toThrow()
  })

  it('rejects whitespace-only names', () => {
    expect(() =>
      generateHeapTrace(
        [{ id: 1, name: '   ', score: 80 }],
        1
      )
    ).toThrow()
  })
})

// ==========================================
// EXECUTION TRACE INTEGRITY
// ==========================================

describe('Execution trace integrity', () => {
  const trace = generateHeapTrace(
    DEFAULT_HEAP_CANDIDATES,
    3
  )

  it('does not mutate input candidates', () => {
    const candidates = makeCandidates(
      [40, 90, 60, 80]
    )

    const original = structuredClone(candidates)

    generateHeapTrace(candidates, 3)

    expect(candidates).toEqual(original)
  })

  it('stores independent heap snapshots', () => {
    const result = generateHeapTrace(
      makeCandidates([50, 90, 80]),
      2
    )

    const populated = result.steps.filter(
      step => step.heap.length > 0
    )

    expect(populated[0].heap).not.toBe(
      populated[1].heap
    )

    expect(populated[0].heap[0]).not.toBe(
      populated[1].heap[0]
    )
  })

  it('records only valid highlighted indices', () => {
    for (const step of trace.steps) {
      for (const index of step.activeIndices) {
        expect(index).toBeGreaterThanOrEqual(0)
        expect(index).toBeLessThan(
          step.heap.length
        )
      }
    }
  })

  it('never decreases operation counters', () => {
    for (let i = 1; i < trace.steps.length; i++) {
      const previous = trace.steps[i - 1].counters
      const current = trace.steps[i].counters

      expect(current.comparisons)
        .toBeGreaterThanOrEqual(previous.comparisons)

      expect(current.swaps)
        .toBeGreaterThanOrEqual(previous.swaps)

      expect(current.insertions)
        .toBeGreaterThanOrEqual(previous.insertions)

      expect(current.extractions)
        .toBeGreaterThanOrEqual(previous.extractions)
    }
  })

  it('preserves all candidates without duplicates', () => {
    const combined = [
      ...trace.topCandidates,
      ...trace.remainingHeap,
    ]

    expect(combined).toHaveLength(7)

    expect(
      new Set(combined.map(c => c.id)).size
    ).toBe(7)

    expect(expectedRanking(combined)).toEqual(
      expectedRanking(DEFAULT_HEAP_CANDIDATES)
    )
  })

  it('preserves heap property after completed operations', () => {
    const completedSteps = trace.steps.filter(
      step =>
        step.operation === 'Insertion complete' ||
        step.operation === 'Extraction complete' ||
        step.phase === 'heap-built' ||
        step.phase === 'complete'
    )

    for (const step of completedSteps) {
      expect(isValidHeap(step.heap)).toBe(true)
    }
  })

  it('records accurate comparison and swap totals', () => {
    const comparisons = trace.steps.filter(
      step => step.operation === 'Compare candidates'
    ).length

    const swaps = trace.steps.filter(
      step => step.operation === 'Swap candidates'
    ).length

    expect(trace.counters.comparisons)
      .toBe(comparisons)

    expect(trace.counters.swaps)
      .toBe(swaps)
  })

  it('final snapshot matches returned result', () => {
    const finalStep = trace.steps.at(-1)

    expect(finalStep?.heap).toEqual(
      trace.remainingHeap
    )

    expect(finalStep?.extracted).toEqual(
      trace.topCandidates
    )

    expect(finalStep?.counters).toEqual(
      trace.counters
    )
  })
})

// ==========================================
// REPRODUCIBLE RANDOMIZED TESTS
// ==========================================

describe('Randomized Max Heap verification', () => {
  let seed = 123456789

  function random(): number {
    seed = (
      Math.imul(seed, 1664525) + 1013904223
    ) >>> 0

    return seed / 4294967296
  }

  for (let test = 1; test <= 100; test++) {
    it(`Randomized dataset ${test}`, () => {
      const size = Math.floor(random() * 16)

      const scores = Array.from(
        { length: size },
        () => Math.floor(random() * 101)
      )

      const candidates = makeCandidates(scores)

      const topK = Math.floor(random() * 21)

      const trace = generateHeapTrace(
        candidates,
        topK
      )

      const expected = expectedRanking(
        candidates
      ).slice(0, topK)

      expect(trace.topCandidates).toEqual(
        expected
      )

      expect(
        isValidHeap(trace.remainingHeap)
      ).toBe(true)

      expect(trace.counters.insertions)
        .toBe(size)

      expect(trace.counters.extractions)
        .toBe(Math.min(size, topK))

      expect(
        trace.topCandidates.length +
        trace.remainingHeap.length
      ).toBe(size)

      const combined = [
        ...trace.topCandidates,
        ...trace.remainingHeap,
      ]

      expect(expectedRanking(combined)).toEqual(
        expectedRanking(candidates)
      )
    })
  }
})