import { describe, it, expect } from 'vitest'

import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

import {
  DEFAULT_TRIE_SKILLS,
  DEFAULT_TRIE_QUERY,
  generateTrieTrace,
} from '../../src/algorithms/trie'

// ==========================================
// C++ PROBE CONFIGURATION
// ==========================================

const PROBE_PATH = resolve(
  process.cwd(),
  '../dsa-engine/tests/trie_probe.exe'
)

interface CppTrieResult {
  exact: boolean
  prefix: boolean
  suggestions: string[]
}

// ==========================================
// EXECUTE ACTUAL C++ TRIE
// ==========================================

function executeCppTrie(
  skills: string[],
  queries: string[]
): CppTrieResult[] {

  if (!existsSync(PROBE_PATH)) {
    throw new Error(
      `C++ Trie probe not found: ${PROBE_PATH}`
    )
  }

  function encode(value: string) {
    return Buffer
      .from(value, 'utf8')
      .toString('hex')
  }

  const input = [
    String(skills.length),

    ...skills.map(encode),

    String(queries.length),

    ...queries.map(encode),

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
      `C++ Trie execution failed: ${
        execution.stderr
      }`
    )
  }

  const output = execution.stdout.trim()

  if (queries.length === 0) {
    expect(output).toBe('')
    return []
  }

  const lines = output.split(/\r?\n/)

  let position = 0

  const results: CppTrieResult[] = []

  function readLine() {

    if (position >= lines.length) {
      throw new Error(
        'Unexpected end of C++ output.'
      )
    }

    return lines[position++]
  }

  function readBoolean() {

    const value = readLine()

    if (value !== '0' && value !== '1') {
      throw new Error(
        `Invalid C++ boolean: ${value}`
      )
    }

    return value === '1'
  }

  function readCount() {

    const value = readLine()

    if (!/^\d+$/.test(value)) {
      throw new Error(
        `Invalid suggestion count: ${value}`
      )
    }

    const count = Number(value)

    if (
      !Number.isSafeInteger(count) ||
      count < 0 ||
      count > skills.length
    ) {
      throw new Error(
        `Unexpected suggestion count: ${count}`
      )
    }

    return count
  }

  for (const query of queries) {

    const exact = readBoolean()

    const prefix = readBoolean()

    const suggestionCount = readCount()

    const suggestions: string[] = []

    for (
      let index = 0;
      index < suggestionCount;
      index++
    ) {

      const encoded = readLine()

      if (
        encoded.length === 0 ||
        encoded.length % 2 !== 0 ||
        !/^[0-9a-f]+$/i.test(encoded)
      ) {
        throw new Error(
          `Invalid encoded suggestion for ${query}`
        )
      }

      suggestions.push(
        Buffer
          .from(encoded, 'hex')
          .toString('utf8')
      )
    }

    results.push({
      exact,
      prefix,
      suggestions,
    })
  }

  expect(position).toBe(lines.length)

  expect(results).toHaveLength(
    queries.length
  )

  return results
}

// ==========================================
// CONSISTENCY VERIFICATION
// ==========================================

function verifyConsistency(
  skills: string[],
  queries: string[]
) {

  const originalSkills = [...skills]

  const originalQueries = [...queries]

  const cppResults = executeCppTrie(
    skills,
    queries
  )

  for (
    let index = 0;
    index < queries.length;
    index++
  ) {

    const query = queries[index]

    const expected = cppResults[index]

    // --------------------------------------
    // EXACT SEARCH
    // --------------------------------------

    const exactTrace = generateTrieTrace(
      skills,
      query,
      'exact'
    )

    expect(
      exactTrace.queryResult,
      `Exact search mismatch for ${JSON.stringify(query)}`
    ).toBe(expected.exact)

    expect(exactTrace.suggestions)
      .toEqual([])

    expect(
      exactTrace.steps.at(-1)!.queryResult
    ).toBe(expected.exact)

    // --------------------------------------
    // PREFIX SEARCH
    // --------------------------------------

    const prefixTrace = generateTrieTrace(
      skills,
      query,
      'prefix'
    )

    expect(
      prefixTrace.queryResult,
      `Prefix search mismatch for ${JSON.stringify(query)}`
    ).toBe(expected.prefix)

    expect(prefixTrace.suggestions)
      .toEqual([])

    expect(
      prefixTrace.steps.at(-1)!.queryResult
    ).toBe(expected.prefix)

    // --------------------------------------
    // AUTOCOMPLETE
    // --------------------------------------

    const suggestionTrace = generateTrieTrace(
      skills,
      query,
      'suggestions'
    )

    expect(
      suggestionTrace.suggestions,
      `Suggestion mismatch for ${JSON.stringify(query)}`
    ).toEqual(expected.suggestions)

    expect(suggestionTrace.queryResult)
      .toBe(expected.suggestions.length > 0)

    expect(
      suggestionTrace.counters.suggestionsFound
    ).toBe(expected.suggestions.length)

    expect(
      suggestionTrace.steps.at(-1)!.suggestions
    ).toEqual(expected.suggestions)

    // --------------------------------------
    // CROSS-OPERATION CONSISTENCY
    // --------------------------------------

    if (expected.exact) {
      expect(expected.prefix).toBe(true)
    }

    expect(expected.prefix)
      .toBe(expected.suggestions.length > 0)

    expect(
      new Set(expected.suggestions).size
    ).toBe(expected.suggestions.length)

    expect(exactTrace.storedWords)
      .toEqual(prefixTrace.storedWords)

    expect(prefixTrace.storedWords)
      .toEqual(suggestionTrace.storedWords)

    expect(exactTrace.totalNodes)
      .toBe(prefixTrace.totalNodes)

    expect(prefixTrace.totalNodes)
      .toBe(suggestionTrace.totalNodes)

    expect(
      exactTrace.steps.at(-1)!.phase
    ).toBe('complete')

    expect(
      prefixTrace.steps.at(-1)!.phase
    ).toBe('complete')

    expect(
      suggestionTrace.steps.at(-1)!.phase
    ).toBe('complete')
  }

  // Verify input immutability

  expect(skills).toEqual(originalSkills)

  expect(queries).toEqual(originalQueries)
}

// ==========================================
// 1. CONTROLLED CONSISTENCY TESTS
// ==========================================

describe('Controlled C++ Trie consistency', () => {

  it('matches the default demonstration dataset', () => {

    verifyConsistency(
      DEFAULT_TRIE_SKILLS,
      [
        DEFAULT_TRIE_QUERY,
        'java',
        'javascript',
        'python',
        'unknown',
        '',
      ]
    )
  })

  it('matches exact complete words', () => {

    verifyConsistency(
      ['Python', 'Java', 'SQL', 'Git'],
      ['python', 'java', 'sql', 'git']
    )
  })

  it('distinguishes prefixes from complete words', () => {

    verifyConsistency(
      ['JavaScript', 'Python'],
      ['j', 'ja', 'java', 'py', 'python']
    )
  })

  it('supports words that are also prefixes', () => {

    verifyConsistency(
      ['Java', 'JavaScript', 'C', 'C++'],
      ['java', 'javas', 'c', 'c+']
    )
  })

  it('handles missing branches', () => {

    verifyConsistency(
      ['Python', 'Java', 'SQL'],
      ['react', 'docker', 'python3', 'jax']
    )
  })

  it('matches case and whitespace normalization', () => {

    verifyConsistency(
      [
        ' PYTHON ',
        '\tJava\n',
        ' SQL ',
        '\rGit\r',
      ],
      [
        'python',
        ' PY ',
        'JAVA',
        '\tsql\n',
        ' GIT ',
      ]
    )
  })

  it('prevents duplicate suggestions', () => {

    verifyConsistency(
      [
        'Java',
        'JAVA',
        ' java ',
        'JavaScript',
        'JAVASCRIPT',
      ],
      ['j', 'ja', 'java', 'javascript']
    )
  })

  it('handles an empty dictionary', () => {

    verifyConsistency(
      [],
      ['java', 'python', 'a', '']
    )
  })

  it('handles an empty query collection', () => {

    verifyConsistency(
      ['Java', 'Python'],
      []
    )
  })

  it('handles empty and whitespace-only queries', () => {

    verifyConsistency(
      ['Java', 'Python'],
      ['', ' ', '\t', '\n', '\r', ' \t\n ']
    )
  })

  it('handles empty dictionary entries', () => {

    verifyConsistency(
      ['', ' ', '\t\n', 'Java', ''],
      ['j', 'java', '', ' ']
    )
  })

  it('matches non-ASCII normalization', () => {

    verifyConsistency(
      [
        'Python🚀',
        'café',
        '中文',
        'اردو',
        'Java',
      ],
      [
        'Python🚀',
        'py🚀',
        'café',
        'caf',
        '中文',
        'اردو',
        '🚀',
      ]
    )
  })

  it('preserves punctuation and ASCII ordering', () => {

    verifyConsistency(
      [
        'C++',
        'C#',
        'C',
        'Node.js',
        'REST API',
        'REST  API',
        'a_',
        'az',
        'a2',
        'a#',
        'a+',
        'a',
      ],
      [
        'c',
        'c+',
        'node.',
        'rest',
        'rest api',
        'rest  api',
        'a',
      ]
    )
  })

  it('supports the maximum dictionary size', () => {

    const skills = Array.from(
      { length: 30 },
      (_, index) => `skill${index}`
    )

    verifyConsistency(
      skills,
      [
        'skill',
        'skill1',
        'skill29',
        'skill30',
        '',
      ]
    )
  })

  it('supports the maximum word length', () => {

    const word = 'a'.repeat(80)

    verifyConsistency(
      [word],
      [
        word,
        'a'.repeat(79),
        'a'.repeat(40),
        'a'.repeat(79) + 'b',
      ]
    )
  })
})

// ==========================================
// 2. RANDOMIZED DATASET GENERATOR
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
  'Java',
  'JavaScript',
  'Python',
  'PyTorch',
  'SQL',
  'SQLite',
  'React',
  'React Native',
  'C',
  'C++',
  'C#',
  'Docker',
  'Git',
  'GitHub',
  'Node.js',
  'TypeScript',
  'HTML',
  'CSS',
  'REST API',
  'REST  API',
  'Machine Learning',
  'FastAPI',
  'PostgreSQL',
  'Linux',
  'Python🚀',
  'café',
  '中文',
  'اردو',
  '',
  ' ',
  '\t',
]

function createDataset(seed: number) {

  const random = createRandom(seed)

  const skills: string[] = []

  const queries: string[] = []

  function chooseSkill() {

    return SKILL_POOL[
      Math.floor(random() * SKILL_POOL.length)
    ]
  }

  function varyValue(value: string) {

    if (random() < 0.3) {
      value = value.toUpperCase()
    }

    if (random() < 0.3) {
      value = ` ${value} `
    }

    if (random() < 0.15) {
      value = `\t${value}\n`
    }

    return value
  }

  const skillCount = Math.floor(
    random() * 31
  )

  for (
    let index = 0;
    index < skillCount;
    index++
  ) {

    skills.push(
      varyValue(chooseSkill())
    )
  }

  const queryCount =
    Math.floor(random() * 6) + 3

  for (
    let index = 0;
    index < queryCount;
    index++
  ) {

    let query =
      skills.length > 0 && random() < 0.5
        ? skills[
            Math.floor(
              random() * skills.length
            )
          ]
        : chooseSkill()

    if (
      random() < 0.6 &&
      query.length > 0
    ) {

      query = query.slice(
        0,
        Math.floor(
          random() * query.length
        ) + 1
      )
    }

    queries.push(
      varyValue(query)
    )
  }

  return {
    skills,
    queries,
  }
}

// ==========================================
// 3. RANDOMIZED CONSISTENCY TESTS
// ==========================================

describe('Randomized C++ Trie consistency', () => {

  for (let seed = 1; seed <= 35; seed++) {

    it(
      `matches actual C++ Trie operations for seed ${seed}`,
      () => {

        const { skills, queries } =
          createDataset(seed)

        verifyConsistency(
          skills,
          queries
        )
      }
    )
  }
})