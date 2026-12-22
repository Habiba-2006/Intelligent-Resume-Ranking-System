import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  generateMergeSortTrace,
  DEFAULT_MERGE_CANDIDATES,
} from '../../src/algorithms/mergeSort'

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
): DSACandidate[] {
  return [...candidates].sort(
    (a, b) =>
      b.score - a.score ||
      a.id - b.id
  )
}

function isSorted(
  candidates: DSACandidate[]
): boolean {
  return candidates.every(
    (candidate, index) => {
      if (index === 0) {
        return true
      }

      const previous =
        candidates[index - 1]

      return (
        previous.score > candidate.score ||
        (
          previous.score === candidate.score &&
          previous.id < candidate.id
        )
      )
    }
  )
}

function expectedWrites(
  size: number
): number {
  if (size <= 1) {
    return 0
  }

  const left = Math.ceil(size / 2)
  const right = Math.floor(size / 2)

  return (
    size +
    expectedWrites(left) +
    expectedWrites(right)
  )
}

// ==========================================
// DEFAULT DATASET
// ==========================================

describe('Default Merge Sort dataset', () => {
  const trace = generateMergeSortTrace(
    DEFAULT_MERGE_CANDIDATES
  )

  it('sorts candidate IDs correctly', () => {
    expect(
      trace.sortedCandidates.map(c => c.id)
    ).toEqual([2, 5, 4, 7, 1, 6, 3])
  })

  it('sorts candidate names correctly', () => {
    expect(
      trace.sortedCandidates.map(c => c.name)
    ).toEqual([
      'Ahmed',
      'Fatima',
      'Ali',
      'Zain',
      'Ayesha',
      'Hamza',
      'Sara',
    ])
  })

  it('sorts scores correctly', () => {
    expect(
      trace.sortedCandidates.map(c => c.score)
    ).toEqual([
      95, 90, 85, 85, 75, 70, 60,
    ])
  })

  it('preserves all seven candidates', () => {
    expect(trace.sortedCandidates)
      .toHaveLength(7)
  })

  it('records fourteen comparisons', () => {
    expect(trace.counters.comparisons)
      .toBe(14)
  })

  it('records twenty main array writes', () => {
    expect(trace.counters.arrayWrites)
      .toBe(20)
  })

  it('records six divisions', () => {
    expect(trace.counters.divisions)
      .toBe(6)
  })

  it('records six completed merges', () => {
    expect(trace.counters.merges)
      .toBe(6)
  })

  it('records correct recursion depth', () => {
    expect(trace.maxDepth).toBe(3)
  })

  it('starts with initialization', () => {
    expect(trace.steps[0].phase)
      .toBe('initialization')
  })

  it('ends with complete phase', () => {
    expect(trace.steps.at(-1)?.phase)
      .toBe('complete')
  })

  it('builds thirteen recursion tree nodes', () => {
    expect(trace.steps.at(-1)?.tree)
      .toHaveLength(13)
  })
})

// ==========================================
// CUSTOM DATASETS
// ==========================================

describe('Custom Merge Sort datasets', () => {
  const datasets = [
    {
      name: 'Equal scores',
      scores: [80, 80, 80, 80],
    },
    {
      name: 'Ascending scores',
      scores: [10, 20, 30, 40, 50],
    },
    {
      name: 'Descending scores',
      scores: [100, 90, 80, 70, 60],
    },
    {
      name: 'Mixed scores',
      scores: [45, 90, 15, 80, 60],
    },
    {
      name: 'Decimal scores',
      scores: [85.25, 85.5, 85.1, 90.75],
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
      name: 'Even dataset',
      scores: [60, 80, 30, 90, 50, 20],
    },
    {
      name: 'Maximum UI dataset',
      scores: [
        75, 95, 60, 85, 90,
        70, 85, 50, 20, 100,
        35, 65, 80, 10, 55,
      ],
    },
  ]

  for (const dataset of datasets) {
    it(`${dataset.name}: correct ranking`, () => {
      const candidates =
        makeCandidates(dataset.scores)

      const trace =
        generateMergeSortTrace(candidates)

      expect(trace.sortedCandidates)
        .toEqual(expectedRanking(candidates))
    })

    it(`${dataset.name}: correct operation totals`, () => {
      const candidates =
        makeCandidates(dataset.scores)

      const trace =
        generateMergeSortTrace(candidates)

      expect(trace.counters.divisions)
        .toBe(candidates.length - 1)

      expect(trace.counters.merges)
        .toBe(candidates.length - 1)

      expect(trace.counters.arrayWrites)
        .toBe(expectedWrites(candidates.length))
    })
  }

  it('uses smaller IDs for equal scores', () => {
    const candidates = [
      { id: 9, name: 'A', score: 80 },
      { id: 3, name: 'B', score: 80 },
      { id: 1, name: 'C', score: 80 },
    ]

    const trace =
      generateMergeSortTrace(candidates)

    expect(
      trace.sortedCandidates.map(c => c.id)
    ).toEqual([1, 3, 9])
  })
})

// ==========================================
// EDGE CASES
// ==========================================

describe('Merge Sort edge cases', () => {
  it('handles empty dataset', () => {
    const trace = generateMergeSortTrace([])

    expect(trace.sortedCandidates)
      .toEqual([])

    expect(trace.counters).toEqual({
      comparisons: 0,
      arrayWrites: 0,
      divisions: 0,
      merges: 0,
    })
  })

  it('handles single candidate', () => {
    const candidates = makeCandidates([75])

    const trace =
      generateMergeSortTrace(candidates)

    expect(trace.sortedCandidates)
      .toEqual(candidates)

    expect(trace.counters.comparisons)
      .toBe(0)

    expect(trace.counters.arrayWrites)
      .toBe(0)
  })

  it('sorts two ascending candidates', () => {
    const trace = generateMergeSortTrace(
      makeCandidates([20, 90])
    )

    expect(
      trace.sortedCandidates.map(c => c.score)
    ).toEqual([90, 20])
  })

  it('sorts two descending candidates', () => {
    const trace = generateMergeSortTrace(
      makeCandidates([90, 20])
    )

    expect(
      trace.sortedCandidates.map(c => c.score)
    ).toEqual([90, 20])
  })

  it('uses one comparison for two candidates', () => {
    const trace = generateMergeSortTrace(
      makeCandidates([90, 20])
    )

    expect(trace.counters.comparisons)
      .toBe(1)
  })

  it('uses two writes for two candidates', () => {
    const trace = generateMergeSortTrace(
      makeCandidates([90, 20])
    )

    expect(trace.counters.arrayWrites)
      .toBe(2)
  })

  it('handles zero score', () => {
    const trace = generateMergeSortTrace(
      makeCandidates([0])
    )

    expect(trace.sortedCandidates[0].score)
      .toBe(0)
  })

  it('handles maximum score', () => {
    const trace = generateMergeSortTrace(
      makeCandidates([100])
    )

    expect(trace.sortedCandidates[0].score)
      .toBe(100)
  })
})

// ==========================================
// INPUT VALIDATION
// ==========================================

describe('Merge Sort input validation', () => {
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
        generateMergeSortTrace(
          makeCandidates([score])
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
        generateMergeSortTrace([
          {
            id,
            name: 'Candidate',
            score: 50,
          },
        ])
      ).toThrow()
    })
  }

  it('rejects duplicate IDs', () => {
    expect(() =>
      generateMergeSortTrace([
        { id: 1, name: 'A', score: 80 },
        { id: 1, name: 'B', score: 90 },
      ])
    ).toThrow()
  })

  it('rejects empty names', () => {
    expect(() =>
      generateMergeSortTrace([
        { id: 1, name: '', score: 80 },
      ])
    ).toThrow()
  })

  it('rejects whitespace-only names', () => {
    expect(() =>
      generateMergeSortTrace([
        { id: 1, name: '   ', score: 80 },
      ])
    ).toThrow()
  })
})

// ==========================================
// EXECUTION TRACE INTEGRITY
// ==========================================

describe('Merge Sort execution trace', () => {
  it('does not mutate original candidates', () => {
    const candidates =
      makeCandidates([75, 95, 60, 85])

    const original =
      structuredClone(candidates)

    generateMergeSortTrace(candidates)

    expect(candidates).toEqual(original)
  })

  it('stores independent array snapshots', () => {
    const trace = generateMergeSortTrace(
      makeCandidates([20, 90, 50])
    )

    expect(trace.steps[0].array)
      .not.toBe(trace.steps[1].array)

    expect(trace.steps[0].array[0])
      .not.toBe(trace.steps[1].array[0])
  })

  it('stores independent tree snapshots', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    const treeSteps = trace.steps.filter(
      step => step.tree.length > 0
    )

    expect(treeSteps[0].tree)
      .not.toBe(treeSteps[1].tree)

    expect(treeSteps[0].tree[0])
      .not.toBe(treeSteps[1].tree[0])
  })

  it('records only valid active indices', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    for (const step of trace.steps) {
      for (const index of step.activeIndices) {
        expect(index).toBeGreaterThanOrEqual(0)

        expect(index)
          .toBeLessThan(step.array.length)
      }
    }
  })

  it('maintains valid temporary array pointers', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    for (const step of trace.steps) {
      expect(step.leftPointer)
        .toBeGreaterThanOrEqual(0)

      expect(step.leftPointer)
        .toBeLessThanOrEqual(
          step.leftArray.length
        )

      expect(step.rightPointer)
        .toBeGreaterThanOrEqual(0)

      expect(step.rightPointer)
        .toBeLessThanOrEqual(
          step.rightArray.length
        )
    }
  })

  it('never decreases operation counters', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    for (let i = 1; i < trace.steps.length; i++) {
      const previous =
        trace.steps[i - 1].counters

      const current =
        trace.steps[i].counters

      expect(current.comparisons)
        .toBeGreaterThanOrEqual(
          previous.comparisons
        )

      expect(current.arrayWrites)
        .toBeGreaterThanOrEqual(
          previous.arrayWrites
        )

      expect(current.divisions)
        .toBeGreaterThanOrEqual(
          previous.divisions
        )

      expect(current.merges)
        .toBeGreaterThanOrEqual(
          previous.merges
        )
    }
  })

  it('records accurate comparison totals', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    const comparisons = trace.steps.filter(
      step => step.phase === 'compare'
    ).length

    expect(comparisons)
      .toBe(trace.counters.comparisons)
  })

  it('records accurate write totals', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    const writes = trace.steps.filter(
      step => step.phase === 'write'
    ).length

    expect(writes)
      .toBe(trace.counters.arrayWrites)
  })

  it('uses sorted temporary arrays', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    const mergeSteps = trace.steps.filter(
      step => step.phase === 'prepare-merge'
    )

    for (const step of mergeSteps) {
      expect(isSorted(step.leftArray))
        .toBe(true)

      expect(isSorted(step.rightArray))
        .toBe(true)
    }
  })

  it('sorts every completed merge range', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    for (const step of trace.steps) {
      if (step.phase !== 'merge-complete') {
        continue
      }

      expect(step.activeRange).not.toBeNull()

      const range = step.activeRange!

      expect(
        isSorted(
          step.array.slice(
            range.left,
            range.right + 1
          )
        )
      ).toBe(true)
    }
  })

  it('marks every final tree node as sorted', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    const final = trace.steps.at(-1)!

    expect(
      final.tree.every(
        node => node.status === 'sorted'
      )
    ).toBe(true)
  })

  it('preserves all candidates in final ranking', () => {
    const candidates =
      DEFAULT_MERGE_CANDIDATES

    const trace =
      generateMergeSortTrace(candidates)

    expect(
      trace.sortedCandidates
        .map(c => c.id)
        .sort((a, b) => a - b)
    ).toEqual(
      candidates
        .map(c => c.id)
        .sort((a, b) => a - b)
    )
  })

  it('clears temporary arrays on completion', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    const final = trace.steps.at(-1)!

    expect(final.leftArray).toEqual([])
    expect(final.rightArray).toEqual([])
    expect(final.activeRange).toBeNull()
    expect(final.activeNodeId).toBeNull()
  })

  it('final snapshot matches returned result', () => {
    const trace = generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )

    expect(trace.steps.at(-1)?.array)
      .toEqual(trace.sortedCandidates)

    expect(trace.steps.at(-1)?.counters)
      .toEqual(trace.counters)
  })
})

// ==========================================
// RANDOMIZED VERIFICATION
// ==========================================

describe('Randomized Merge Sort verification', () => {
  let seed = 123456789

  function random(): number {
    seed = (
      Math.imul(seed, 1664525) +
      1013904223
    ) >>> 0

    return seed / 4294967296
  }

  for (let test = 1; test <= 100; test++) {
    const size = Math.floor(random() * 16)

    const scores = Array.from(
      { length: size },
      () => Math.floor(random() * 101)
    )

    const candidates = makeCandidates(scores)

    it(`Randomized dataset ${test}`, () => {
      const trace =
        generateMergeSortTrace(candidates)

      expect(trace.sortedCandidates)
        .toEqual(expectedRanking(candidates))

      expect(isSorted(trace.sortedCandidates))
        .toBe(true)

      expect(trace.sortedCandidates)
        .toHaveLength(size)

      expect(trace.counters.divisions)
        .toBe(Math.max(0, size - 1))

      expect(trace.counters.merges)
        .toBe(Math.max(0, size - 1))

      expect(trace.counters.arrayWrites)
        .toBe(expectedWrites(size))

      expect(trace.steps.at(-1)?.array)
        .toEqual(trace.sortedCandidates)

      expect(trace.steps.at(-1)?.tree)
        .toHaveLength(
          size === 0 ? 0 : 2 * size - 1
        )
    })
  }
})
