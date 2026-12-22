import {
  describe,
  expect,
  it,
} from 'vitest'

import {
  spawnSync,
} from 'node:child_process'

import {
  resolve,
} from 'node:path'

import {
  existsSync,
} from 'node:fs'

import {
  generateMergeSortTrace,
  DEFAULT_MERGE_CANDIDATES,
} from '../../src/algorithms/mergeSort'

import type {
  DSACandidate,
} from '../../src/algorithms/types'

// ==========================================
// C++ ENGINE CONFIGURATION
// ==========================================

const ENGINE_PATH = resolve(
  process.cwd(),
  '../dsa-engine/ranking_engine.exe'
)

const REQUIRED_SKILLS = Array.from(
  { length: 100 },
  (_, index) => `skill${index + 1}`
)

interface EngineCandidate {
  id: number
  name: string
  score: number
}

interface EngineResponse {
  totalCandidates: number
  rankingConsistent: boolean
  fullRanking: EngineCandidate[]
  topCandidates: EngineCandidate[]
}

// ==========================================
// EXECUTE REAL C++ ENGINE
// ==========================================

function runCppEngine(
  candidates: DSACandidate[],
  topK: number
): EngineResponse {
  if (!existsSync(ENGINE_PATH)) {
    throw new Error(
      `C++ engine not found: ${ENGINE_PATH}`
    )
  }

  const hasDecimals = candidates.some(
    candidate =>
      !Number.isInteger(candidate.score)
  )

  const request = {
    job: {
      title: 'Merge Sort Consistency Test',

      requiredSkills: hasDecimals
        ? []
        : REQUIRED_SKILLS,

      requiredExperience: hasDecimals
        ? 100
        : 0,

      requiredEducation: '',

      preferredProjects: [],

      preferredCertifications: [],

      additionalRequirements: [],

      weights: {
        skills: hasDecimals ? 0 : 100,
        experience: hasDecimals ? 100 : 0,
        projects: 0,
        education: 0,
        certifications: 0,
        additionalRequirements: 0,
      },
    },

    candidates: candidates.map(candidate => ({
      id: candidate.id,

      name: candidate.name,

      skills: hasDecimals
        ? []
        : REQUIRED_SKILLS.slice(
            0,
            candidate.score
          ),

      experience: hasDecimals
        ? candidate.score
        : 0,

      education: '',

      projects: [],

      certifications: [],

      additionalQualifications: [],
    })),

    topK,
  }

  const result = spawnSync(
    ENGINE_PATH,
    [],
    {
      input: JSON.stringify(request),
      encoding: 'utf8',
      timeout: 15000,
      maxBuffer: 10 * 1024 * 1024,
      windowsHide: true,
    }
  )

  if (result.error) {
    throw result.error
  }

  if (result.status !== 0) {
    throw new Error(
      `C++ engine failed: ${result.stderr}`
    )
  }

  return JSON.parse(
    result.stdout
  ) as EngineResponse
}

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

// ==========================================
// CROSS-ENGINE VERIFICATION
// ==========================================

function verifyConsistency(
  candidates: DSACandidate[],
  topK: number
) {
  const cpp = runCppEngine(
    candidates,
    topK
  )

  // Verify engine response metadata.

  expect(cpp.totalCandidates)
    .toBe(candidates.length)

  expect(cpp.rankingConsistent)
    .toBe(true)

  expect(cpp.fullRanking)
    .toHaveLength(candidates.length)

  // Verify actual C++ scores.

  for (const candidate of candidates) {
    const ranked = cpp.fullRanking.find(
      item => item.id === candidate.id
    )

    expect(ranked).toBeDefined()

    expect(ranked?.name)
      .toBe(candidate.name)

    expect(ranked?.score)
      .toBeCloseTo(candidate.score, 8)
  }

  // Use actual C++ scores to isolate
  // sorting from floating-point differences.

  const actualCandidates = candidates.map(
    candidate => {
      const ranked = cpp.fullRanking.find(
        item => item.id === candidate.id
      )!

      return {
        id: candidate.id,
        name: candidate.name,
        score: ranked.score,
      }
    }
  )

  // Preserve the input dataset.

  const original =
    structuredClone(actualCandidates)

  // Execute TypeScript Merge Sort.

  const visualizer = generateMergeSortTrace(
    actualCandidates
  )

  // Compare complete candidate ordering.

  expect(
    visualizer.sortedCandidates.map(c => c.id)
  ).toEqual(
    cpp.fullRanking.map(c => c.id)
  )

  expect(
    visualizer.sortedCandidates.map(c => c.name)
  ).toEqual(
    cpp.fullRanking.map(c => c.name)
  )

  expect(
    visualizer.sortedCandidates.map(c => c.score)
  ).toEqual(
    cpp.fullRanking.map(c => c.score)
  )

  // Independently verify ordering.

  expect(visualizer.sortedCandidates)
    .toEqual(
      expectedRanking(actualCandidates)
    )

  // Verify candidate conservation.

  expect(visualizer.sortedCandidates)
    .toHaveLength(candidates.length)

  expect(
    new Set(
      visualizer.sortedCandidates.map(c => c.id)
    ).size
  ).toBe(candidates.length)

  // Verify input immutability.

  expect(actualCandidates)
    .toEqual(original)

  // Verify the final execution snapshot.

  expect(
    visualizer.steps.at(-1)?.array
  ).toEqual(
    visualizer.sortedCandidates
  )

  expect(
    visualizer.steps.at(-1)?.phase
  ).toBe('complete')

  // Verify recursion and merge totals.

  expect(visualizer.counters.divisions)
    .toBe(
      Math.max(0, candidates.length - 1)
    )

  expect(visualizer.counters.merges)
    .toBe(
      Math.max(0, candidates.length - 1)
    )

  // Cross-check the C++ Max Heap shortlist
  // against the complete Merge Sort ranking.

  const expectedTopCount = Math.min(
    topK,
    candidates.length
  )

  expect(cpp.topCandidates)
    .toHaveLength(expectedTopCount)

  expect(
    cpp.topCandidates.map(c => c.id)
  ).toEqual(
    visualizer.sortedCandidates
      .slice(0, expectedTopCount)
      .map(c => c.id)
  )
}

// ==========================================
// CONTROLLED DATASETS
// ==========================================

describe('C++ Merge Sort consistency', () => {
  it('matches default dataset', () => {
    verifyConsistency(
      DEFAULT_MERGE_CANDIDATES,
      3
    )
  })

  it('matches equal-score tie breaking', () => {
    verifyConsistency(
      [
        { id: 9, name: 'A', score: 80 },
        { id: 3, name: 'B', score: 80 },
        { id: 1, name: 'C', score: 80 },
        { id: 7, name: 'D', score: 80 },
      ],
      3
    )
  })

  it('matches ascending scores', () => {
    verifyConsistency(
      makeCandidates([
        10, 20, 30, 40, 50,
      ]),
      3
    )
  })

  it('matches descending scores', () => {
    verifyConsistency(
      makeCandidates([
        100, 90, 80, 70, 60,
      ]),
      3
    )
  })

  it('matches empty dataset', () => {
    verifyConsistency([], 3)
  })

  it('matches single candidate', () => {
    verifyConsistency(
      makeCandidates([75]),
      1
    )
  })

  it('matches decimal scores', () => {
    verifyConsistency(
      makeCandidates([
        85.25,
        85.50,
        85.10,
        90.75,
        85.25,
      ]),
      3
    )
  })

  it('matches boundary scores', () => {
    verifyConsistency(
      makeCandidates([
        0, 100, 0, 100, 50,
      ]),
      5
    )
  })

  it('matches ranking when Top K is zero', () => {
    verifyConsistency(
      makeCandidates([
        50, 80, 90,
      ]),
      0
    )
  })

  it('matches maximum UI dataset', () => {
    verifyConsistency(
      makeCandidates([
        75, 95, 60, 85, 90,
        70, 85, 50, 20, 100,
        35, 65, 80, 10, 55,
      ]),
      20
    )
  })
})

// ==========================================
// RANDOMIZED CROSS-ENGINE TESTS
// ==========================================

describe('Randomized C++ Merge Sort consistency', () => {
  let seed = 246813579

  function random(): number {
    seed = (
      Math.imul(seed, 1664525) +
      1013904223
    ) >>> 0

    return seed / 4294967296
  }

  for (let test = 1; test <= 40; test++) {
    const size = Math.floor(
      random() * 16
    )

    const useDecimals = test % 2 === 0

    const scores = Array.from(
      { length: size },
      () => {
        if (useDecimals) {
          return (
            Math.floor(random() * 10001)
            / 100
          )
        }

        return Math.floor(
          random() * 101
        )
      }
    )

    const candidates = makeCandidates(scores)

    // Shuffle candidate input ordering.

    for (
      let i = candidates.length - 1;
      i > 0;
      i--
    ) {
      const j = Math.floor(
        random() * (i + 1)
      )

      const temporary = candidates[i]

      candidates[i] = candidates[j]

      candidates[j] = temporary
    }

    const topK = Math.floor(
      random() * 21
    )

    it(`Cross-engine dataset ${test}`, () => {
      verifyConsistency(
        candidates,
        topK
      )
    })
  }
})