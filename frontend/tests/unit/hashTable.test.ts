import {
  describe,
  it,
  expect,
} from 'vitest'

import {
  HASH_TABLE_SIZE,
  HASH_MULTIPLIER,
  DEFAULT_CANDIDATE_SKILLS,
  DEFAULT_REQUIRED_SKILLS,
  normalizeHashValue,
  calculateHash,
  generateHashTableTrace,
} from '../../src/algorithms/hashTable'

// ==========================================
// INDEPENDENT REFERENCE IMPLEMENTATION
// ==========================================

function referenceNormalize(
  value: string
): string {
  return value
    .replace(/[^\x00-\x7F]/g, '')
    .toLowerCase()
    .replace(/^[ \t\n\r]+|[ \t\n\r]+$/g, '')
}

function referenceHash(
  value: string
): number {
  let hash = 0

  for (const character of referenceNormalize(value)) {
    hash = (
      hash * 31 +
      character.charCodeAt(0)
    ) % 101
  }

  return hash
}

function referenceMatching(
  candidates: string[],
  requirements: string[]
) {
  const stored = new Set(
    candidates
      .map(referenceNormalize)
      .filter(Boolean)
  )

  const required = [
    ...new Set(
      requirements
        .map(referenceNormalize)
        .filter(Boolean)
    ),
  ]

  const matched = required.filter(
    skill => stored.has(skill)
  )

  const missing = required.filter(
    skill => !stored.has(skill)
  )

  return {
    stored: [...stored],
    required,
    matched,
    missing,

    percentage:
      required.length === 0
        ? null
        : matched.length /
          required.length * 100,
  }
}

// ==========================================
// VERIFIED COLLISION PAIR
// ==========================================

// aa = (97 × 31 + 97) % 101 = 75
// di = (100 × 31 + 105) % 101 = 75

const COLLISION_A = 'aa'
const COLLISION_B = 'di'

// ==========================================
// 1. CONFIGURATION
// ==========================================

describe('Hash Table configuration', () => {
  it('uses exactly 101 buckets', () => {
    expect(HASH_TABLE_SIZE).toBe(101)
  })

  it('uses multiplier 31', () => {
    expect(HASH_MULTIPLIER).toBe(31)
  })

  it('initializes independent empty buckets', () => {
    const trace =
      generateHashTableTrace([], [])

    expect(trace.buckets).toHaveLength(101)

    expect(
      trace.buckets.every(
        bucket => bucket.length === 0
      )
    ).toBe(true)

    expect(
      new Set(trace.buckets).size
    ).toBe(101)
  })
})

// ==========================================
// 2. NORMALIZATION
// ==========================================

describe('String normalization', () => {
  const cases: [string, string][] = [
    ['Python', 'python'],
    ['PYTHON', 'python'],
    ['pYtHoN', 'python'],
    [' Python ', 'python'],
    ['\tSQL\t', 'sql'],
    ['\nGit\n', 'git'],
    ['\rDocker\r', 'docker'],
    ['  FastAPI  ', 'fastapi'],
    ['C++', 'c++'],
    ['C#', 'c#'],
    ['Node.js', 'node.js'],
    ['REST API', 'rest api'],
    ['REST  API', 'rest  api'],
    ['Machine Learning', 'machine learning'],
    ['café', 'caf'],
    ['Python🚀', 'python'],
    ['中文', ''],
    ['اردو', ''],
    ['', ''],
    ['   ', ''],
    ['\t\n\r ', ''],
    ['123', '123'],
    ['A-B_C', 'a-b_c'],
    ['A\tB', 'a\tb'],
    ['\u000bPython\u000b', '\u000bpython\u000b'],
    ['\u00a0Python\u00a0', 'python'],
  ]

  it.each(cases)(
    'normalizes %j to %j',
    (input, expected) => {
      expect(
        normalizeHashValue(input)
      ).toBe(expected)
    }
  )
})

// ==========================================
// 3. POLYNOMIAL HASHING
// ==========================================

describe('Polynomial hash function', () => {
  const values = [
    'Python',
    'SQL',
    'Git',
    'Docker',
    'FastAPI',
    'React',
    'Java',
    'C++',
    'C#',
    'Node.js',
    'REST API',
    'Machine Learning',
    '',
    ' ',
    'a',
    'z',
    '123',
    'Python🚀',
    'A'.repeat(80),
    'aa',
    'di',
  ]

  it.each(values)(
    'matches reference hash for %j',
    value => {
      expect(
        calculateHash(value)
      ).toBe(referenceHash(value))
    }
  )

  it('returns an index between 0 and 100', () => {
    for (const value of values) {
      const hash = calculateHash(value)

      expect(hash).toBeGreaterThanOrEqual(0)
      expect(hash).toBeLessThan(101)
      expect(Number.isInteger(hash)).toBe(true)
    }
  })

  it('produces identical hashes after normalization', () => {
    expect(
      calculateHash(' PYTHON ')
    ).toBe(calculateHash('python'))
  })

  it('produces a verified collision', () => {
    expect(COLLISION_A).not.toBe(COLLISION_B)

    expect(
      calculateHash(COLLISION_A)
    ).toBe(calculateHash(COLLISION_B))
  })
})

// ==========================================
// 4. DEFAULT DATASET
// ==========================================

describe('Default demonstration dataset', () => {
  const trace = generateHashTableTrace(
    DEFAULT_CANDIDATE_SKILLS,
    DEFAULT_REQUIRED_SKILLS
  )

  it('contains 101 buckets', () => {
    expect(trace.buckets).toHaveLength(101)
  })

  it('matches four required skills', () => {
    expect(trace.matchedSkills).toEqual([
      'python',
      'sql',
      'git',
      'docker',
    ])
  })

  it('identifies two missing skills', () => {
    expect(trace.missingSkills).toEqual([
      'react',
      'java',
    ])
  })

  it('calculates the correct matching percentage', () => {
    expect(trace.matchPercentage)
      .toBeCloseTo(66.6666666667, 8)
  })

  it('processes six unique requirements', () => {
    expect(trace.totalRequirements).toBe(6)
  })

  it('demonstrates duplicate prevention', () => {
    expect(trace.counters.duplicates)
      .toBeGreaterThanOrEqual(1)
  })

  it('demonstrates a collision', () => {
    expect(trace.counters.collisions)
      .toBeGreaterThanOrEqual(1)
  })

  it('has at least one multi-entry chain', () => {
    expect(trace.longestChain)
      .toBeGreaterThanOrEqual(2)
  })

  it('records four successful searches', () => {
    expect(
      trace.counters.successfulSearches
    ).toBe(4)
  })

  it('records two unsuccessful searches', () => {
    expect(
      trace.counters.unsuccessfulSearches
    ).toBe(2)
  })

  it('calculates the correct load factor', () => {
    expect(trace.loadFactor).toBe(
      trace.counters.successfulInsertions / 101
    )
  })
})

// ==========================================
// 5. INSERTION AND DUPLICATES
// ==========================================

describe('Insertion and duplicate prevention', () => {
  it('inserts one skill into the correct bucket', () => {
    const trace =
      generateHashTableTrace(['Python'], [])

    expect(
      trace.buckets[calculateHash('Python')]
    ).toEqual(['python'])
  })

  it('stores normalized values', () => {
    const trace =
      generateHashTableTrace([' SQL '], [])

    expect(trace.buckets.flat()).toEqual([
      'sql',
    ])
  })

  it('prevents identical duplicates', () => {
    const trace =
      generateHashTableTrace(
        ['Python', 'Python'],
        []
      )

    expect(trace.buckets.flat()).toEqual([
      'python',
    ])

    expect(trace.counters.duplicates).toBe(1)
  })

  it('prevents case-insensitive duplicates', () => {
    const trace =
      generateHashTableTrace(
        ['Python', 'PYTHON', 'python'],
        []
      )

    expect(trace.counters.successfulInsertions)
      .toBe(1)

    expect(trace.counters.duplicates).toBe(2)
  })

  it('prevents whitespace-normalized duplicates', () => {
    const trace =
      generateHashTableTrace(
        ['SQL', ' SQL ', '\tSQL\n'],
        []
      )

    expect(trace.counters.successfulInsertions)
      .toBe(1)

    expect(trace.counters.duplicates).toBe(2)
  })

  it('ignores empty candidate skills', () => {
    const trace =
      generateHashTableTrace(
        ['', ' ', '\t', 'Python'],
        []
      )

    expect(trace.counters.ignoredInputs).toBe(3)

    expect(trace.buckets.flat()).toEqual([
      'python',
    ])
  })

  it('ignores non-ASCII-only inputs', () => {
    const trace =
      generateHashTableTrace(
        ['中文', 'اردو', '🚀'],
        []
      )

    expect(trace.counters.ignoredInputs).toBe(3)

    expect(trace.buckets.flat()).toEqual([])
  })

  it('preserves internal spaces', () => {
    const trace =
      generateHashTableTrace(
        ['REST API', 'REST  API'],
        []
      )

    expect(trace.buckets.flat()).toContain(
      'rest api'
    )

    expect(trace.buckets.flat()).toContain(
      'rest  api'
    )

    expect(trace.counters.successfulInsertions)
      .toBe(2)
  })

  it('accepts the maximum 30 candidate entries', () => {
    const candidates = Array.from(
      { length: 30 },
      (_, index) => `skill${index}`
    )

    const trace =
      generateHashTableTrace(candidates, [])

    expect(trace.counters.successfulInsertions)
      .toBe(30)
  })

  it('accepts an 80-character skill', () => {
    const value = 'a'.repeat(80)

    const trace =
      generateHashTableTrace([value], [value])

    expect(trace.matchPercentage).toBe(100)
  })
})

// ==========================================
// 6. COLLISION HANDLING
// ==========================================

describe('Separate chaining', () => {
  it('stores distinct colliding strings', () => {
    const trace =
      generateHashTableTrace(
        [COLLISION_A, COLLISION_B],
        []
      )

    expect(
      trace.buckets[
        calculateHash(COLLISION_A)
      ]
    ).toEqual([
      COLLISION_A,
      COLLISION_B,
    ])
  })

  it('counts one distinct collision', () => {
    const trace =
      generateHashTableTrace(
        [COLLISION_A, COLLISION_B],
        []
      )

    expect(trace.counters.collisions).toBe(1)
  })

  it('preserves insertion order in a chain', () => {
    const trace =
      generateHashTableTrace(
        [COLLISION_B, COLLISION_A],
        []
      )

    expect(
      trace.buckets[
        calculateHash(COLLISION_A)
      ]
    ).toEqual([
      COLLISION_B,
      COLLISION_A,
    ])
  })

  it('finds the first entry in a collision chain', () => {
    const trace =
      generateHashTableTrace(
        [COLLISION_A, COLLISION_B],
        [COLLISION_A]
      )

    expect(trace.matchPercentage).toBe(100)
  })

  it('finds the second entry in a collision chain', () => {
    const trace =
      generateHashTableTrace(
        [COLLISION_A, COLLISION_B],
        [COLLISION_B]
      )

    expect(trace.matchPercentage).toBe(100)
  })

  it('does not treat equal hashes as equal strings', () => {
    const trace =
      generateHashTableTrace(
        [COLLISION_A],
        [COLLISION_B]
      )

    expect(trace.matchPercentage).toBe(0)

    expect(trace.missingSkills).toEqual([
      COLLISION_B,
    ])
  })

  it('does not count duplicate insertion as collision', () => {
    const trace =
      generateHashTableTrace(
        [COLLISION_A, COLLISION_A],
        []
      )

    expect(trace.counters.collisions).toBe(0)

    expect(trace.counters.duplicates).toBe(1)
  })

  it('prevents duplicates inside collision chains', () => {
    const trace =
      generateHashTableTrace(
        [
          COLLISION_A,
          COLLISION_B,
          COLLISION_B,
        ],
        []
      )

    expect(trace.counters.collisions).toBe(1)
    expect(trace.counters.duplicates).toBe(1)
    expect(trace.longestChain).toBe(2)
  })

  it('reports correct occupied bucket count', () => {
    const trace =
      generateHashTableTrace(
        [COLLISION_A, COLLISION_B],
        []
      )

    expect(trace.occupiedBuckets).toBe(1)
    expect(trace.longestChain).toBe(2)
  })

  it('counts chain comparisons correctly', () => {
    const trace =
      generateHashTableTrace(
        [COLLISION_A, COLLISION_B],
        [COLLISION_B]
      )

    // One comparison during insertion.
    // Two comparisons during search.

    expect(
      trace.counters.chainComparisons
    ).toBe(3)
  })
})

// ==========================================
// 7. QUALIFICATION MATCHING
// ==========================================

describe('Exact qualification matching', () => {
  const cases = [
    {
      name: 'all skills matched',
      candidates: ['Python', 'SQL'],
      required: ['Python', 'SQL'],
      score: 100,
    },
    {
      name: 'half the skills matched',
      candidates: ['Python'],
      required: ['Python', 'SQL'],
      score: 50,
    },
    {
      name: 'no skills matched',
      candidates: ['Java'],
      required: ['Python'],
      score: 0,
    },
    {
      name: 'case insensitive matching',
      candidates: ['PYTHON'],
      required: ['python'],
      score: 100,
    },
    {
      name: 'whitespace normalization',
      candidates: [' SQL '],
      required: ['SQL'],
      score: 100,
    },
    {
      name: 'duplicate requirements',
      candidates: ['Python'],
      required: ['Python', 'PYTHON', 'SQL'],
      score: 50,
    },
    {
      name: 'partial strings do not match',
      candidates: ['JavaScript'],
      required: ['Java'],
      score: 0,
    },
    {
      name: 'prefixes do not match',
      candidates: ['Python'],
      required: ['Py'],
      score: 0,
    },
    {
      name: 'punctuation remains significant',
      candidates: ['C++'],
      required: ['C'],
      score: 0,
    },
    {
      name: 'different internal spaces',
      candidates: ['REST API'],
      required: ['REST  API'],
      score: 0,
    },
    {
      name: 'empty candidate dataset',
      candidates: [],
      required: ['Python'],
      score: 0,
    },
    {
      name: 'empty requirement dataset',
      candidates: ['Python'],
      required: [],
      score: null,
    },
    {
      name: 'both datasets empty',
      candidates: [],
      required: [],
      score: null,
    },
    {
      name: 'blank requirements ignored',
      candidates: ['Python'],
      required: ['', ' ', 'Python'],
      score: 100,
    },
    {
      name: 'all requirements normalize to empty',
      candidates: ['Python'],
      required: ['', '中文', ' '],
      score: null,
    },
    {
      name: 'non-ASCII removal',
      candidates: ['Python🚀'],
      required: ['Python'],
      score: 100,
    },
    {
      name: 'one of three skills matched',
      candidates: ['Python'],
      required: ['Python', 'SQL', 'Git'],
      score: 100 / 3,
    },
    {
      name: 'two of three skills matched',
      candidates: ['Python', 'SQL'],
      required: ['Python', 'SQL', 'Git'],
      score: 200 / 3,
    },
  ]

  it.each(cases)(
    '$name',
    ({ candidates, required, score }) => {
      const trace =
        generateHashTableTrace(
          candidates,
          required
        )

      if (score === null) {
        expect(trace.matchPercentage).toBeNull()
      } else {
        expect(trace.matchPercentage)
          .toBeCloseTo(score, 8)
      }
    }
  )
})

// ==========================================
// 8. INPUT VALIDATION
// ==========================================

describe('Input validation', () => {
  it('rejects more than 30 candidate entries', () => {
    expect(() =>
      generateHashTableTrace(
        Array(31).fill('Python'),
        []
      )
    ).toThrow()
  })

  it('rejects more than 30 required entries', () => {
    expect(() =>
      generateHashTableTrace(
        [],
        Array(31).fill('Python')
      )
    ).toThrow()
  })

  it('rejects candidate skills longer than 80 characters', () => {
    expect(() =>
      generateHashTableTrace(
        ['a'.repeat(81)],
        []
      )
    ).toThrow()
  })

  it('rejects required skills longer than 80 characters', () => {
    expect(() =>
      generateHashTableTrace(
        [],
        ['a'.repeat(81)]
      )
    ).toThrow()
  })

  it('rejects non-string candidate entries', () => {
    expect(() =>
      generateHashTableTrace(
        [123] as unknown as string[],
        []
      )
    ).toThrow()
  })

  it('rejects non-string required entries', () => {
    expect(() =>
      generateHashTableTrace(
        [],
        [null] as unknown as string[]
      )
    ).toThrow()
  })

  it('rejects invalid candidate arrays', () => {
    expect(() =>
      generateHashTableTrace(
        null as unknown as string[],
        []
      )
    ).toThrow()
  })

  it('rejects invalid required arrays', () => {
    expect(() =>
      generateHashTableTrace(
        [],
        'Python' as unknown as string[]
      )
    ).toThrow()
  })
})

// ==========================================
// 9. EXECUTION TRACE
// ==========================================

describe('Execution trace correctness', () => {
  const trace = generateHashTableTrace(
    [
      'Python',
      ' PYTHON ',
      COLLISION_A,
      COLLISION_B,
      '',
    ],
    ['Python', COLLISION_B, 'React']
  )

  it('starts with initialization', () => {
    expect(trace.steps[0].phase)
      .toBe('initialization')
  })

  it('starts with empty buckets', () => {
    expect(
      trace.steps[0].buckets.flat()
    ).toEqual([])
  })

  it('starts with zero counters', () => {
    expect(
      Object.values(trace.steps[0].counters)
        .every(value => value === 0)
    ).toBe(true)
  })

  it('ends with completion', () => {
    expect(trace.steps.at(-1)?.phase)
      .toBe('complete')
  })

  it('final buckets match the result', () => {
    expect(trace.steps.at(-1)?.buckets)
      .toEqual(trace.buckets)
  })

  it('final counters match the result', () => {
    expect(trace.steps.at(-1)?.counters)
      .toEqual(trace.counters)
  })

  it('final matched skills match the result', () => {
    expect(trace.steps.at(-1)?.matchedSkills)
      .toEqual(trace.matchedSkills)
  })

  it('final missing skills match the result', () => {
    expect(trace.steps.at(-1)?.missingSkills)
      .toEqual(trace.missingSkills)
  })

  it('processes every unique requirement', () => {
    expect(
      trace.steps.at(-1)?.processedRequirements
    ).toBe(trace.totalRequirements)
  })

  it('records normalization operations', () => {
    expect(
      trace.steps.some(
        step => step.phase === 'normalize'
      )
    ).toBe(true)
  })

  it('records collision operations', () => {
    expect(
      trace.steps.some(
        step => step.phase === 'collision'
      )
    ).toBe(true)
  })

  it('records duplicate prevention', () => {
    expect(
      trace.steps.some(
        step => step.phase === 'duplicate'
      )
    ).toBe(true)
  })

  it('records ignored inputs', () => {
    expect(
      trace.steps.some(
        step => step.phase === 'ignored'
      )
    ).toBe(true)
  })

  it('records successful searches', () => {
    expect(
      trace.steps.some(
        step => step.phase === 'search-found'
      )
    ).toBe(true)
  })

  it('records unsuccessful searches', () => {
    expect(
      trace.steps.some(
        step => step.phase === 'search-missing'
      )
    ).toBe(true)
  })

  it('records correct character calculations', () => {
    for (const step of trace.steps) {
      for (const calculation of step.calculations) {
        expect(calculation.ascii).toBe(
          calculation.character.charCodeAt(0)
        )

        expect(calculation.currentHash).toBe(
          (
            calculation.previousHash * 31 +
            calculation.ascii
          ) % 101
        )
      }
    }
  })

  it('records correct bucket selections', () => {
    for (const step of trace.steps) {
      if (step.activeBucket !== null) {
        expect(step.activeBucket).toBe(
          referenceHash(step.normalizedValue)
        )
      }
    }
  })

  it('keeps counters monotonically increasing', () => {
    for (
      let index = 1;
      index < trace.steps.length;
      index++
    ) {
      const previous =
        trace.steps[index - 1].counters

      const current =
        trace.steps[index].counters

      for (
        const key of Object.keys(current) as
          (keyof typeof current)[]
      ) {
        expect(current[key])
          .toBeGreaterThanOrEqual(previous[key])
      }
    }
  })

  it('keeps snapshots independent', () => {
    const result =
      generateHashTableTrace(['Python'], [])

    result.buckets[
      calculateHash('Python')
    ].push('modified')

    expect(
      result.steps.at(-1)?.buckets.flat()
    ).not.toContain('modified')
  })

  it('does not mutate original inputs', () => {
    const candidates = [' Python ', 'SQL']
    const requirements = ['Python', 'Git']

    const originalCandidates = [...candidates]
    const originalRequirements = [...requirements]

    generateHashTableTrace(
      candidates,
      requirements
    )

    expect(candidates).toEqual(originalCandidates)

    expect(requirements)
      .toEqual(originalRequirements)
  })
})

// ==========================================
// 10. SEEDED RANDOMIZED TESTING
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
  'Machine Learning',
  'HTML',
  'CSS',
  'Linux',
  'aa',
  'di',
  '中文',
  '',
  ' ',
]

describe('Randomized Hash Table verification', () => {
  for (let seed = 1; seed <= 100; seed++) {
    it(`matches reference implementation for seed ${seed}`, () => {
      const random = createRandom(seed)

      function randomDataset(): string[] {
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

            return skill
          }
        )
      }

      const candidates = randomDataset()
      const required = randomDataset()

      const originalCandidates = [...candidates]
      const originalRequired = [...required]

      const expected = referenceMatching(
        candidates,
        required
      )

      const trace = generateHashTableTrace(
        candidates,
        required
      )

      // Matching correctness.

      expect(trace.matchedSkills)
        .toEqual(expected.matched)

      expect(trace.missingSkills)
        .toEqual(expected.missing)

      expect(trace.totalRequirements)
        .toBe(expected.required.length)

      if (expected.percentage === null) {
        expect(trace.matchPercentage)
          .toBeNull()
      } else {
        expect(trace.matchPercentage)
          .toBeCloseTo(expected.percentage, 8)
      }

      // Stored values.

      expect(trace.buckets.flat().sort())
        .toEqual([...expected.stored].sort())

      expect(
        new Set(trace.buckets.flat()).size
      ).toBe(expected.stored.length)

      // Bucket placement.

      trace.buckets.forEach(
        (bucket, index) => {
          for (const skill of bucket) {
            expect(referenceHash(skill))
              .toBe(index)
          }
        }
      )

      // Operation counters.

      expect(trace.counters.insertionAttempts)
        .toBe(candidates.length)

      expect(trace.counters.successfulInsertions)
        .toBe(expected.stored.length)

      expect(trace.counters.searches)
        .toBe(expected.required.length)

      expect(trace.counters.successfulSearches)
        .toBe(expected.matched.length)

      expect(trace.counters.unsuccessfulSearches)
        .toBe(expected.missing.length)

      expect(trace.counters.collisions).toBe(
        expected.stored.length -
        trace.occupiedBuckets
      )

      expect(
        trace.counters.successfulInsertions +
        trace.counters.duplicates +
        trace.counters.ignoredInputs
      ).toBe(candidates.length)

      // Table statistics.

      expect(trace.occupiedBuckets).toBe(
        trace.buckets.filter(
          bucket => bucket.length > 0
        ).length
      )

      expect(trace.longestChain).toBe(
        Math.max(
          ...trace.buckets.map(
            bucket => bucket.length
          )
        )
      )

      expect(trace.loadFactor).toBe(
        expected.stored.length / 101
      )

      // Final execution state.

      expect(trace.steps.at(-1)?.phase)
        .toBe('complete')

      expect(trace.steps.at(-1)?.buckets)
        .toEqual(trace.buckets)

      expect(trace.steps.at(-1)?.counters)
        .toEqual(trace.counters)

      // Input immutability.

      expect(candidates)
        .toEqual(originalCandidates)

      expect(required)
        .toEqual(originalRequired)
    })
  }
})