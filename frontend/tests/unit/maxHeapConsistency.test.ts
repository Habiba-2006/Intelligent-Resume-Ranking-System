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
  generateHeapTrace,
  DEFAULT_HEAP_CANDIDATES,
} from '../../src/algorithms/maxHeap'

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

  const request = {
    job: {
      title: 'Max Heap Consistency Test',

      requiredSkills: REQUIRED_SKILLS,

      requiredExperience: 0,

      requiredEducation: '',

      preferredProjects: [],

      preferredCertifications: [],

      additionalRequirements: [],

      weights: {
        skills: 100,
        experience: 0,
        projects: 0,
        education: 0,
        certifications: 0,
        additionalRequirements: 0,
      },
    },

    candidates: candidates.map(candidate => ({
      id: candidate.id,

      name: candidate.name,

      skills: REQUIRED_SKILLS.slice(
        0,
        candidate.score
      ),

      experience: 0,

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

function verifyConsistency(
  candidates: DSACandidate[],
  topK: number
) {
  const cpp = runCppEngine(
    candidates,
    topK
  )

  expect(cpp.totalCandidates)
    .toBe(candidates.length)

  expect(cpp.rankingConsistent)
    .toBe(true)

  expect(cpp.fullRanking)
    .toHaveLength(candidates.length)

  // Verify that the scoring engine produced
  // the intended scores.

  for (const candidate of candidates) {
    const ranked = cpp.fullRanking.find(
      item => item.id === candidate.id
    )

    expect(ranked).toBeDefined()

    expect(ranked?.score)
      .toBeCloseTo(candidate.score, 8)
  }

  // Use actual C++ scores to isolate heap
  // ordering from floating-point differences.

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

  const visualizer = generateHeapTrace(
    actualCandidates,
    topK
  )

  expect(
    visualizer.topCandidates.map(c => c.id)
  ).toEqual(
    cpp.topCandidates.map(c => c.id)
  )

  expect(
    visualizer.topCandidates.map(c => c.name)
  ).toEqual(
    cpp.topCandidates.map(c => c.name)
  )

  expect(
    visualizer.topCandidates.map(c => c.score)
  ).toEqual(
    cpp.topCandidates.map(c => c.score)
  )

  expect(cpp.topCandidates)
    .toHaveLength(
      Math.min(topK, candidates.length)
    )

  expect(visualizer.remainingHeap)
    .toHaveLength(
      candidates.length -
      Math.min(topK, candidates.length)
    )
}

// ==========================================
// CONTROLLED DATASETS
// ==========================================

describe('C++ Max Heap consistency', () => {
  it('matches default dataset', () => {
    verifyConsistency(
      DEFAULT_HEAP_CANDIDATES,
      3
    )
  })

  it('matches equal-score tie breaking', () => {
    verifyConsistency(
      makeCandidates([80, 80, 80, 80]),
      3
    )
  })

  it('matches ascending scores', () => {
    verifyConsistency(
      makeCandidates([10, 20, 30, 40, 50]),
      3
    )
  })

  it('matches descending scores', () => {
    verifyConsistency(
      makeCandidates([100, 90, 80, 70, 60]),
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

  it('matches Top K equal to zero', () => {
    verifyConsistency(
      makeCandidates([50, 80, 90]),
      0
    )
  })

  it('matches oversized Top K', () => {
    verifyConsistency(
      makeCandidates([50, 80, 90]),
      20
    )
  })

  it('matches boundary scores', () => {
    verifyConsistency(
      makeCandidates([0, 100, 0, 100]),
      4
    )
  })

  it('matches non-sequential candidate IDs', () => {
    verifyConsistency(
      [
        { id: 9, name: 'A', score: 80 },
        { id: 3, name: 'B', score: 80 },
        { id: 1, name: 'C', score: 80 },
      ],
      3
    )
  })
})

// ==========================================
// RANDOMIZED CROSS-ENGINE TESTS
// ==========================================

describe('Randomized C++ consistency', () => {
  let seed = 987654321

  function random(): number {
    seed = (
      Math.imul(seed, 1664525) + 1013904223
    ) >>> 0

    return seed / 4294967296
  }

  for (let test = 1; test <= 40; test++) {
    const size = Math.floor(
      random() * 16
    )

    const scores = Array.from(
      { length: size },
      () => Math.floor(random() * 101)
    )

    const candidates = makeCandidates(scores)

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