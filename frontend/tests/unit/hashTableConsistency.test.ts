import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

import {
  DEFAULT_CANDIDATE_SKILLS,
  DEFAULT_REQUIRED_SKILLS,
  normalizeHashValue,
  generateHashTableTrace,
} from '../../src/algorithms/hashTable'

// ==========================================
// C++ TEST EXECUTABLE
// ==========================================

const PROBE_PATH = resolve(
  process.cwd(),
  '../dsa-engine/tests/hash_table_probe.exe'
)

// ==========================================
// EXECUTE C++ HASH TABLE
// ==========================================

function executeCppHashTable(
  candidates: string[],
  requirements: string[]
): boolean[] {
  if (!existsSync(PROBE_PATH)) {
    throw new Error(
      'C++ Hash Table executable not found. Compile hash_table_probe.cpp first.'
    )
  }

  const encode = (value: string) =>
    Buffer.from(value, 'utf8').toString('hex')

  const input = [
    String(candidates.length),
    ...candidates.map(encode),
    String(requirements.length),
    ...requirements.map(encode),
    '',
  ].join('\n')

  const execution = spawnSync(
    PROBE_PATH,
    [],
    {
      input,
      encoding: 'utf8',
      timeout: 15000,
      maxBuffer: 1024 * 1024,
      windowsHide: true,
    }
  )

  if (execution.error) {
    throw execution.error
  }

  if (execution.status !== 0) {
    throw new Error(
      `C++ execution failed: ${execution.stderr}`
    )
  }

  const output = execution.stdout.trim()

  if (requirements.length === 0) {
    expect(output).toBe('')
    return []
  }

  const lines = output.split(/\r?\n/)

  expect(lines).toHaveLength(
    requirements.length
  )

  for (const line of lines) {
    expect(['0', '1']).toContain(line)
  }

  return lines.map(line => line === '1')
}

// ==========================================
// VERIFY CONSISTENCY
// ==========================================

function verifyConsistency(
  candidates: string[],
  requirements: string[]
): void {
  const originalCandidates = [...candidates]
  const originalRequirements = [...requirements]

  const trace = generateHashTableTrace(
    candidates,
    requirements
  )

  const cppResults = executeCppHashTable(
    candidates,
    requirements
  )

  const expectedMatched: string[] = []
  const expectedMissing: string[] = []

  const seen = new Set<string>()
  const stored = new Set(trace.buckets.flat())

  requirements.forEach((requirement, index) => {
    const normalized =
      normalizeHashValue(requirement)

    const cppFound = cppResults[index]

    const tsFound =
      normalized !== '' &&
      stored.has(normalized)

    expect(tsFound).toBe(cppFound)

    if (
      normalized === '' ||
      seen.has(normalized)
    ) {
      return
    }

    seen.add(normalized)

    if (cppFound) {
      expectedMatched.push(normalized)
    } else {
      expectedMissing.push(normalized)
    }
  })

  expect(trace.matchedSkills)
    .toEqual(expectedMatched)

  expect(trace.missingSkills)
    .toEqual(expectedMissing)

  expect(trace.totalRequirements)
    .toBe(seen.size)

  if (seen.size === 0) {
    expect(trace.matchPercentage).toBeNull()
  } else {
    expect(trace.matchPercentage)
      .toBeCloseTo(
        expectedMatched.length / seen.size * 100,
        8
      )
  }

  expect(trace.counters.searches)
    .toBe(seen.size)

  expect(trace.counters.successfulSearches)
    .toBe(expectedMatched.length)

  expect(trace.counters.unsuccessfulSearches)
    .toBe(expectedMissing.length)

  const finalStep = trace.steps.at(-1)

  expect(finalStep?.phase)
    .toBe('complete')

  expect(finalStep?.matchedSkills)
    .toEqual(expectedMatched)

  expect(finalStep?.missingSkills)
    .toEqual(expectedMissing)

  expect(finalStep?.processedRequirements)
    .toBe(seen.size)

  expect(candidates)
    .toEqual(originalCandidates)

  expect(requirements)
    .toEqual(originalRequirements)
}

// ==========================================
// 15 CONTROLLED TESTS
// ==========================================

describe('Controlled C++ Hash Table consistency', () => {
  const cases = [
    {
      name: 'default demonstration dataset',
      candidates: [...DEFAULT_CANDIDATE_SKILLS],
      requirements: [...DEFAULT_REQUIRED_SKILLS],
    },
    {
      name: 'all skills matched',
      candidates: ['Python', 'SQL', 'Git'],
      requirements: ['Python', 'SQL', 'Git'],
    },
    {
      name: 'all skills missing',
      candidates: ['Python', 'SQL'],
      requirements: ['Java', 'React', 'Docker'],
    },
    {
      name: 'case and whitespace normalization',
      candidates: [' PYTHON ', '\tSQL\n', ' Git '],
      requirements: ['python', 'SQL', 'GIT'],
    },
    {
      name: 'duplicate skills and requirements',
      candidates: [
        'Python',
        'PYTHON',
        ' python ',
        'SQL',
      ],
      requirements: [
        'Python',
        'PYTHON',
        'SQL',
        'React',
        ' react ',
      ],
    },
    {
      name: 'collision chain matching',
      candidates: ['aa', 'di'],
      requirements: ['aa', 'di', 'AA', 'Python'],
    },
    {
      name: 'collision does not create false matches',
      candidates: ['aa'],
      requirements: ['di', 'aa'],
    },
    {
      name: 'empty candidate dataset',
      candidates: [],
      requirements: ['Python', 'SQL'],
    },
    {
      name: 'empty requirement dataset',
      candidates: ['Python', 'SQL'],
      requirements: [],
    },
    {
      name: 'both datasets empty',
      candidates: [],
      requirements: [],
    },
    {
      name: 'empty and whitespace-only values',
      candidates: ['', ' ', '\t', '\r\n', 'Python'],
      requirements: ['', ' ', '\t', 'Python', 'Java'],
    },
    {
      name: 'non-ASCII normalization',
      candidates: [
        'Python🚀',
        'café',
        '中文',
        'اردو',
      ],
      requirements: [
        'Python',
        'caf',
        '中文',
        'اردو',
        '🚀',
      ],
    },
    {
      name: 'punctuation and internal whitespace',
      candidates: [
        'C++',
        'C#',
        'Node.js',
        'REST API',
        'Machine  Learning',
      ],
      requirements: [
        'C',
        'C++',
        'C#',
        'Node.js',
        'REST  API',
        'Machine Learning',
        'Machine  Learning',
      ],
    },
    {
      name: 'maximum dataset size',
      candidates: Array.from(
        { length: 30 },
        (_, index) => `skill${index}`
      ),
      requirements: Array.from(
        { length: 30 },
        (_, index) => `skill${index + 15}`
      ),
    },
    {
      name: 'maximum skill length',
      candidates: [
        'a'.repeat(80),
        'B'.repeat(80),
      ],
      requirements: [
        'A'.repeat(80),
        'b'.repeat(80),
        'c'.repeat(80),
      ],
    },
  ]

  it.each(cases)(
    '$name',
    ({ candidates, requirements }) => {
      verifyConsistency(
        candidates,
        requirements
      )
    }
  )
})

// ==========================================
// SEEDED RANDOM GENERATOR
// ==========================================

function createRandom(seed: number) {
  let state = seed >>> 0

  return () => {
    state = (
      Math.imul(state, 1664525) +
      1013904223
    ) >>> 0

    return state / 4294967296
  }
}

const SKILL_POOL = [
  'Python',
  'SQL',
  'Git',
  'Java',
  'JavaScript',
  'React',
  'Docker',
  'FastAPI',
  'C++',
  'C#',
  'Node.js',
  'PostgreSQL',
  'REST API',
  'REST  API',
  'Machine Learning',
  'HTML',
  'CSS',
  'Linux',
  'TypeScript',
  'MongoDB',
  'aa',
  'di',
  'Python🚀',
  'café',
  '中文',
  'اردو',
  '',
  ' ',
  '\t',
]

// ==========================================
// 35 RANDOMIZED TESTS
// ==========================================

describe('Randomized C++ Hash Table consistency', () => {
  for (let seed = 1; seed <= 35; seed++) {
    it(`matches actual C++ searches for seed ${seed}`, () => {
      const random = createRandom(seed)

      function createDataset(): string[] {
        const count =
          Math.floor(random() * 31)

        return Array.from(
          { length: count },
          () => {
            let skill = SKILL_POOL[
              Math.floor(
                random() * SKILL_POOL.length
              )
            ]

            if (random() < 0.3) {
              skill = skill.toUpperCase()
            }

            if (random() < 0.3) {
              skill = ` ${skill} `
            }

            if (random() < 0.15) {
              skill = `\t${skill}\n`
            }

            return skill
          }
        )
      }

      const candidates = createDataset()
      const requirements = createDataset()

      verifyConsistency(
        candidates,
        requirements
      )
    })
  }
})