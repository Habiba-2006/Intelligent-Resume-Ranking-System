import { describe, it, expect } from 'vitest'

import {
  TRIE_CHAR_COUNT,
  MAX_TRIE_WORDS,
  MAX_TRIE_WORD_LENGTH,
  DEFAULT_TRIE_SKILLS,
  DEFAULT_TRIE_QUERY,
  normalizeTrieValue,
  validateTrieInputs,
  generateTrieTrace,
} from '../../src/algorithms/trie'

import type {
  TrieTrace,
  TrieQueryMode,
} from '../../src/algorithms/trie'

// ==========================================
// INDEPENDENT REFERENCE IMPLEMENTATION
// ==========================================

function referenceNormalize(value: string) {
  return value
    .replace(/[^\x00-\x7F]/g, '')
    .toLowerCase()
    .replace(/^[ \t\n\r]+|[ \t\n\r]+$/g, '')
}

function referenceWords(skills: string[]) {
  return [
    ...new Set(
      skills
        .map(referenceNormalize)
        .filter(Boolean)
    ),
  ]
}

function referenceQuery(
  skills: string[],
  query: string,
  mode: TrieQueryMode
) {
  const words = referenceWords(skills)
  const normalized = referenceNormalize(query)

  if (!normalized) {
    return {
      result: false,
      suggestions: [],
    }
  }

  const matches = words
    .filter(word => word.startsWith(normalized))
    .sort()

  return {
    result:
      mode === 'exact'
        ? words.includes(normalized)
        : matches.length > 0,

    suggestions:
      mode === 'suggestions'
        ? matches
        : [],
  }
}

// ==========================================
// STRUCTURAL INTEGRITY HELPER
// ==========================================

function verifyStructure(trace: TrieTrace) {
  const nodes = trace.nodes

  expect(nodes.length).toBeGreaterThan(0)

  expect(nodes[0]).toMatchObject({
    id: 0,
    parentId: null,
    character: '',
    prefix: '',
    depth: 0,
    isEnd: false,
  })

  const visited = new Set<number>()

  let edgeCount = 0

  function visit(id: number) {
    expect(visited.has(id)).toBe(false)

    visited.add(id)

    const node = nodes[id]

    expect(node.id).toBe(id)

    for (const [ascii, childId] of
      Object.entries(node.children)) {

      const child = nodes[childId]

      expect(Number(ascii))
        .toBeGreaterThanOrEqual(0)

      expect(Number(ascii))
        .toBeLessThan(TRIE_CHAR_COUNT)

      expect(child.parentId).toBe(id)

      expect(child.depth)
        .toBe(node.depth + 1)

      expect(child.character.charCodeAt(0))
        .toBe(Number(ascii))

      expect(child.prefix)
        .toBe(node.prefix + child.character)

      edgeCount++

      visit(childId)
    }
  }

  visit(0)

  expect(visited.size).toBe(nodes.length)

  expect(edgeCount).toBe(nodes.length - 1)

  expect(trace.totalNodes).toBe(nodes.length)

  expect(trace.totalEdges).toBe(edgeCount)

  const terminalWords = nodes
    .filter(node => node.isEnd)
    .map(node => node.prefix)
    .sort()

  expect(terminalWords)
    .toEqual([...trace.storedWords].sort())

  expect(trace.totalWords)
    .toBe(terminalWords.length)

  expect(trace.maxDepth)
    .toBe(Math.max(...nodes.map(node => node.depth)))

  expect(trace.counters.nodesCreated)
    .toBe(nodes.length - 1)

  expect(trace.counters.successfulInsertions)
    .toBe(trace.totalWords)
}

// ==========================================
// GENERAL CONSISTENCY HELPER
// ==========================================

function verifyTrace(
  skills: string[],
  query: string,
  mode: TrieQueryMode
) {
  const originalSkills = [...skills]

  const trace = generateTrieTrace(
    skills,
    query,
    mode
  )

  const expected = referenceQuery(
    skills,
    query,
    mode
  )

  expect(trace.queryResult)
    .toBe(expected.result)

  expect(trace.suggestions)
    .toEqual(expected.suggestions)

  expect(trace.storedWords)
    .toEqual(referenceWords(skills))

  expect(trace.normalizedQuery)
    .toBe(referenceNormalize(query))

  expect(trace.queryMode).toBe(mode)

  expect(trace.counters.insertionAttempts)
    .toBe(skills.length)

  expect(
    trace.counters.successfulInsertions +
    trace.counters.duplicates +
    trace.counters.ignoredInputs
  ).toBe(skills.length)

  expect(trace.counters.suggestionsFound)
    .toBe(expected.suggestions.length)

  expect(trace.steps[0].phase)
    .toBe('initialization')

  const finalStep = trace.steps.at(-1)!

  expect(finalStep.phase).toBe('complete')

  expect(finalStep.queryResult)
    .toBe(expected.result)

  expect(finalStep.suggestions)
    .toEqual(expected.suggestions)

  expect(finalStep.nodes).toEqual(trace.nodes)

  expect(finalStep.counters)
    .toEqual(trace.counters)

  expect(skills).toEqual(originalSkills)

  verifyStructure(trace)

  return trace
}

// ==========================================
// 1. CONFIGURATION TESTS
// ==========================================

describe('Trie configuration', () => {
  it('uses 128 ASCII slots', () => {
    expect(TRIE_CHAR_COUNT).toBe(128)
  })

  it('supports up to 30 dictionary entries', () => {
    expect(MAX_TRIE_WORDS).toBe(30)
  })

  it('supports strings up to 80 characters', () => {
    expect(MAX_TRIE_WORD_LENGTH).toBe(80)
  })

  it('contains 11 default inputs', () => {
    expect(DEFAULT_TRIE_SKILLS).toHaveLength(11)
  })

  it('uses ja as the default query', () => {
    expect(DEFAULT_TRIE_QUERY).toBe('ja')
  })
})

// ==========================================
// 2. NORMALIZATION TESTS
// ==========================================

describe('Trie string normalization', () => {
  const cases: [string, string][] = [
    ['Python', 'python'],
    ['PYTHON', 'python'],
    ['python', 'python'],
    [' Python ', 'python'],
    ['   SQL   ', 'sql'],
    ['\tJava\t', 'java'],
    ['\nReact\n', 'react'],
    ['\rDocker\r', 'docker'],
    [' \tGit\r\n ', 'git'],
    ['C++', 'c++'],
    ['C#', 'c#'],
    ['Node.js', 'node.js'],
    ['ASP.NET', 'asp.net'],
    ['REST API', 'rest api'],
    ['REST  API', 'rest  api'],
    ['Machine Learning', 'machine learning'],
    ['Python🚀', 'python'],
    ['café', 'caf'],
    ['中文', ''],
    ['اردو', ''],
    ['🚀', ''],
    ['', ''],
    ['   ', ''],
    ['\t\n\r', ''],
    ['A-B_C', 'a-b_c'],
    ['HTML5', 'html5'],
    ['123', '123'],
    ['A\tB', 'a\tb'],
    ['A\nB', 'a\nb'],
    ['A/B', 'a/b'],
  ]

  it.each(cases)(
    'normalizes %j to %j',
    (input, expected) => {
      expect(normalizeTrieValue(input))
        .toBe(expected)
    }
  )
})

// ==========================================
// 3. INSERTION AND STRUCTURE TESTS
// ==========================================

describe('Trie insertion and structure', () => {
  it('creates an empty root', () => {
    const trace = verifyTrace([], '', 'exact')

    expect(trace.totalNodes).toBe(1)
    expect(trace.totalEdges).toBe(0)
    expect(trace.totalWords).toBe(0)
  })

  it('inserts a single character', () => {
    const trace = verifyTrace(['a'], 'a', 'exact')

    expect(trace.totalNodes).toBe(2)
    expect(trace.totalWords).toBe(1)
  })

  it('inserts a complete word', () => {
    const trace = verifyTrace(
      ['Python'], 'Python', 'exact'
    )

    expect(trace.totalNodes).toBe(7)
    expect(trace.maxDepth).toBe(6)
  })

  it('reuses shared prefixes', () => {
    const trace = verifyTrace(
      ['Java', 'JavaScript'],
      'java',
      'exact'
    )

    expect(trace.totalNodes).toBe(11)
    expect(trace.counters.nodesReused).toBe(4)
  })

  it('supports independent root branches', () => {
    const trace = verifyTrace(
      ['Java', 'Python', 'SQL'],
      'sql',
      'exact'
    )

    expect(
      Object.keys(trace.nodes[0].children)
    ).toHaveLength(3)
  })

  it('supports a word that is also a prefix', () => {
    const trace = verifyTrace(
      ['Java', 'JavaScript'],
      'java',
      'exact'
    )

    const node = trace.nodes.find(
      item => item.prefix === 'java'
    )!

    expect(node.isEnd).toBe(true)

    expect(
      Object.keys(node.children).length
    ).toBeGreaterThan(0)
  })

  it('marks shorter words inserted later', () => {
    const trace = verifyTrace(
      ['JavaScript', 'Java'],
      'java',
      'exact'
    )

    expect(trace.totalWords).toBe(2)
    expect(trace.totalNodes).toBe(11)
  })

  it('prevents exact duplicates', () => {
    const trace = verifyTrace(
      ['Python', 'Python', 'Python'],
      'python',
      'exact'
    )

    expect(trace.totalWords).toBe(1)
    expect(trace.counters.duplicates).toBe(2)
  })

  it('prevents case-insensitive duplicates', () => {
    const trace = verifyTrace(
      ['Python', 'PYTHON', 'python'],
      'python',
      'exact'
    )

    expect(trace.counters.duplicates).toBe(2)
  })

  it('prevents whitespace-normalized duplicates', () => {
    const trace = verifyTrace(
      ['Java', ' java ', '\tJAVA\n'],
      'java',
      'exact'
    )

    expect(trace.counters.duplicates).toBe(2)
  })

  it('ignores empty inputs', () => {
    const trace = verifyTrace(
      ['', ' ', '\t\n'],
      'java',
      'exact'
    )

    expect(trace.counters.ignoredInputs).toBe(3)
    expect(trace.totalNodes).toBe(1)
  })

  it('ignores non-ASCII-only inputs', () => {
    const trace = verifyTrace(
      ['中文', 'اردو', '🚀'],
      'java',
      'exact'
    )

    expect(trace.counters.ignoredInputs).toBe(3)
  })

  it('preserves punctuation in technical skills', () => {
    verifyTrace(
      ['C', 'C++', 'C#', 'Node.js'],
      'c++',
      'exact'
    )
  })

  it('preserves internal spaces', () => {
    const trace = verifyTrace(
      ['REST API', 'REST  API'],
      'rest api',
      'exact'
    )

    expect(trace.totalWords).toBe(2)
  })

  it('supports the maximum dictionary entry count', () => {
    const skills = Array.from(
      { length: 30 },
      (_, index) => `skill${index}`
    )

    const trace = verifyTrace(
      skills, 'skill', 'suggestions'
    )

    expect(trace.totalWords).toBe(30)
    expect(trace.suggestions).toHaveLength(30)
  })

  it('supports the maximum word length', () => {
    const word = 'a'.repeat(80)

    const trace = verifyTrace(
      [word], word, 'exact'
    )

    expect(trace.totalNodes).toBe(81)
    expect(trace.maxDepth).toBe(80)
  })

  it('builds the default dictionary correctly', () => {
    const trace = verifyTrace(
      DEFAULT_TRIE_SKILLS,
      DEFAULT_TRIE_QUERY,
      'suggestions'
    )

    expect(trace.totalWords).toBe(10)
    expect(trace.counters.duplicates).toBe(1)
    expect(trace.counters.insertionAttempts).toBe(11)
  })
})

// ==========================================
// 4. EXACT SEARCH TESTS
// ==========================================

describe('Trie exact search', () => {
  const skills = [
    'Java',
    'JavaScript',
    'Python',
    'PyTorch',
    'C++',
    'C#',
    'REST API',
  ]

  const cases: [string, boolean][] = [
    ['java', true],
    ['Java', true],
    ['JAVA', true],
    [' java ', true],
    ['javascript', true],
    ['python', true],
    ['PYTHON🚀', true],
    ['pytorch', true],
    ['c++', true],
    ['c#', true],
    ['rest api', true],
    ['REST API', true],
    ['ja', false],
    ['jav', false],
    ['javas', false],
    ['py', false],
    ['pyt', false],
    ['c', false],
    ['java developer', false],
    ['python3', false],
    ['react', false],
    ['rest', false],
    ['rest  api', false],
    ['', false],
    ['   ', false],
    ['中文', false],
  ]

  it.each(cases)(
    'searches %j and returns %s',
    (query, expected) => {
      const trace = verifyTrace(
        skills,
        query,
        'exact'
      )

      expect(trace.queryResult).toBe(expected)
    }
  )
})

// ==========================================
// 5. PREFIX SEARCH TESTS
// ==========================================

describe('Trie prefix search', () => {
  const skills = [
    'Java',
    'JavaScript',
    'Python',
    'PyTorch',
    'React Native',
    'C++',
    'C#',
  ]

  const cases: [string, boolean][] = [
    ['j', true],
    ['ja', true],
    ['jav', true],
    ['java', true],
    ['javas', true],
    ['javascript', true],
    ['p', true],
    ['py', true],
    ['pyt', true],
    ['python', true],
    ['pytorch', true],
    ['react', true],
    ['react n', true],
    ['c', true],
    ['c+', true],
    ['c#', true],
    [' JA ', true],
    ['ja🚀', true],
    ['javascriptx', false],
    ['python3', false],
    ['sql', false],
    ['c-', false],
    ['', false],
    [' ', false],
    ['中文', false],
  ]

  it.each(cases)(
    'checks prefix %j and returns %s',
    (query, expected) => {
      const trace = verifyTrace(
        skills,
        query,
        'prefix'
      )

      expect(trace.queryResult).toBe(expected)
    }
  )
})

// ==========================================
// 6. AUTOCOMPLETE TESTS
// ==========================================

describe('Trie autocomplete suggestions', () => {
  const skills = [
    'JavaScript',
    'Java',
    'Python',
    'PyTorch',
    'SQL',
    'SQLite',
    'React Native',
    'React',
    'C++',
    'C#',
    'C',
    ' JAVA ',
  ]

  const cases: [string, string[]][] = [
    ['j', ['java', 'javascript']],
    ['ja', ['java', 'javascript']],
    ['java', ['java', 'javascript']],
    ['javas', ['javascript']],
    ['javascript', ['javascript']],
    ['p', ['python', 'pytorch']],
    ['py', ['python', 'pytorch']],
    ['python', ['python']],
    ['pytorch', ['pytorch']],
    ['s', ['sql', 'sqlite']],
    ['sql', ['sql', 'sqlite']],
    ['sqli', ['sqlite']],
    ['react', ['react', 'react native']],
    ['react n', ['react native']],
    ['c', ['c', 'c#', 'c++']],
    ['c+', ['c++']],
    ['c#', ['c#']],
    [' JA ', ['java', 'javascript']],
    ['ja🚀', ['java', 'javascript']],
    ['unknown', []],
    ['javascriptx', []],
    ['', []],
    ['   ', []],
    ['中文', []],
  ]

  it.each(cases)(
    'collects suggestions for %j',
    (query, expected) => {
      const trace = verifyTrace(
        skills,
        query,
        'suggestions'
      )

      expect(trace.suggestions).toEqual(expected)
    }
  )

  it('returns suggestions in ASCII order', () => {
    const trace = verifyTrace(
      ['a_', 'az', 'a2', 'a#', 'a+', 'a'],
      'a',
      'suggestions'
    )

    expect(trace.suggestions).toEqual([
      'a',
      'a#',
      'a+',
      'a2',
      'a_',
      'az',
    ])
  })

  it('does not depend on insertion order', () => {
    const first = generateTrieTrace(
      skills, 'c', 'suggestions'
    )

    const second = generateTrieTrace(
      [...skills].reverse(),
      'c',
      'suggestions'
    )

    expect(first.suggestions)
      .toEqual(second.suggestions)
  })

  it('does not return duplicate suggestions', () => {
    const trace = verifyTrace(
      ['Java', 'JAVA', ' java '],
      'j',
      'suggestions'
    )

    expect(trace.suggestions).toEqual(['java'])
  })

  it('collects only the matching subtree', () => {
    const trace = verifyTrace(
      ['Java', 'JavaScript', 'Python'],
      'java',
      'suggestions'
    )

    expect(trace.counters.collectionVisits)
      .toBe(7)
  })
})

// ==========================================
// 7. COUNTER TESTS
// ==========================================

describe('Trie operation counters', () => {
  it('counts created nodes without the root', () => {
    const trace = generateTrieTrace(
      ['abc'], '', 'exact'
    )

    expect(trace.counters.nodesCreated).toBe(3)
  })

  it('counts reused nodes', () => {
    const trace = generateTrieTrace(
      ['abc', 'abd'], '', 'exact'
    )

    expect(trace.counters.nodesReused).toBe(2)
  })

  it('counts duplicate insertion traversal', () => {
    const trace = generateTrieTrace(
      ['abc', 'abc'], '', 'exact'
    )

    expect(trace.counters.nodesReused).toBe(3)
    expect(trace.counters.duplicates).toBe(1)
  })

  it('counts insertion character checks', () => {
    const trace = generateTrieTrace(
      ['abc', 'abd'], '', 'exact'
    )

    expect(trace.counters.characterChecks).toBe(6)
  })

  it('counts successful query traversals', () => {
    const trace = generateTrieTrace(
      ['abc'], 'abc', 'exact'
    )

    expect(trace.counters.queryTraversals).toBe(3)
    expect(trace.counters.characterChecks).toBe(6)
  })

  it('counts failed character checks', () => {
    const trace = generateTrieTrace(
      ['abc'], 'abx', 'exact'
    )

    expect(trace.counters.queryTraversals).toBe(2)
    expect(trace.counters.characterChecks).toBe(6)
  })

  it('does not collect words during exact search', () => {
    const trace = generateTrieTrace(
      ['abc'], 'abc', 'exact'
    )

    expect(trace.counters.collectionVisits).toBe(0)
    expect(trace.counters.suggestionsFound).toBe(0)
  })

  it('does not collect words during prefix search', () => {
    const trace = generateTrieTrace(
      ['abc'], 'a', 'prefix'
    )

    expect(trace.counters.collectionVisits).toBe(0)
  })

  it('counts autocomplete collection visits', () => {
    const trace = generateTrieTrace(
      ['abc', 'abd'], 'ab', 'suggestions'
    )

    expect(trace.counters.collectionVisits).toBe(3)
    expect(trace.counters.suggestionsFound).toBe(2)
  })

  it('counts ignored insertions', () => {
    const trace = generateTrieTrace(
      ['', ' ', 'abc'], '', 'exact'
    )

    expect(trace.counters.insertionAttempts).toBe(3)
    expect(trace.counters.ignoredInputs).toBe(2)
    expect(trace.counters.successfulInsertions).toBe(1)
  })
})

// ==========================================
// 8. EXECUTION SNAPSHOT TESTS
// ==========================================

describe('Trie execution snapshots', () => {
  it('starts with an empty root', () => {
    const trace = generateTrieTrace(
      ['abc'], 'a', 'prefix'
    )

    expect(trace.steps[0].nodes).toHaveLength(1)
    expect(trace.steps[0].queryResult).toBeNull()
  })

  it('records normalization', () => {
    const trace = generateTrieTrace(
      [' JAVA '], 'ja', 'prefix'
    )

    const step = trace.steps.find(
      item =>
        item.phase === 'normalize' &&
        item.action === 'insert'
    )!

    expect(step.originalValue).toBe(' JAVA ')
    expect(step.normalizedValue).toBe('java')
  })

  it('records character checks', () => {
    const trace = generateTrieTrace(
      ['abc'], 'a', 'exact'
    )

    expect(
      trace.steps.some(
        step => step.phase === 'character-check'
      )
    ).toBe(true)
  })

  it('records node creation', () => {
    const trace = generateTrieTrace(
      ['abc'], 'a', 'exact'
    )

    expect(
      trace.steps.filter(
        step => step.phase === 'node-created'
      )
    ).toHaveLength(3)
  })

  it('records node reuse', () => {
    const trace = generateTrieTrace(
      ['abc', 'abd'], 'a', 'prefix'
    )

    expect(
      trace.steps.filter(
        step => step.phase === 'node-reused'
      )
    ).toHaveLength(2)
  })

  it('records terminal word markers', () => {
    const trace = generateTrieTrace(
      ['abc'], 'abc', 'exact'
    )

    const step = trace.steps.find(
      item => item.phase === 'word-marked'
    )!

    expect(step.nodes[step.activeNodeId!].isEnd)
      .toBe(true)
  })

  it('records duplicate handling', () => {
    const trace = generateTrieTrace(
      ['abc', 'ABC'], '', 'exact'
    )

    expect(
      trace.steps.some(
        step => step.phase === 'duplicate'
      )
    ).toBe(true)
  })

  it('records ignored inputs', () => {
    const trace = generateTrieTrace(
      [''], '', 'exact'
    )

    expect(
      trace.steps.some(
        step => step.phase === 'ignored'
      )
    ).toBe(true)
  })

  it('records the beginning of a query', () => {
    const trace = generateTrieTrace(
      ['abc'], 'ab', 'prefix'
    )

    const step = trace.steps.find(
      item => item.phase === 'query-start'
    )!

    expect(step.activePath).toEqual([0])
    expect(step.action).toBe('prefix')
  })

  it('records a missing character', () => {
    const trace = generateTrieTrace(
      ['abc'], 'ax', 'exact'
    )

    expect(
      trace.steps.some(
        step => step.phase === 'missing-character'
      )
    ).toBe(true)
  })

  it('records exact end-of-word verification', () => {
    const trace = generateTrieTrace(
      ['abc'], 'ab', 'exact'
    )

    expect(
      trace.steps.some(
        step => step.phase === 'end-check'
      )
    ).toBe(true)

    expect(trace.queryResult).toBe(false)
  })

  it('records successful queries', () => {
    const trace = generateTrieTrace(
      ['abc'], 'ab', 'prefix'
    )

    expect(
      trace.steps.some(
        step => step.phase === 'query-found'
      )
    ).toBe(true)
  })

  it('records unsuccessful queries', () => {
    const trace = generateTrieTrace(
      ['abc'], 'xyz', 'prefix'
    )

    expect(
      trace.steps.some(
        step => step.phase === 'query-not-found'
      )
    ).toBe(true)
  })

  it('records recursive collection visits', () => {
    const trace = generateTrieTrace(
      ['abc', 'abd'], 'ab', 'suggestions'
    )

    expect(
      trace.steps.filter(
        step => step.phase === 'collect-visit'
      )
    ).toHaveLength(3)
  })

  it('records each collected suggestion', () => {
    const trace = generateTrieTrace(
      ['abc', 'abd'], 'ab', 'suggestions'
    )

    expect(
      trace.steps.filter(
        step => step.phase === 'suggestion-added'
      )
    ).toHaveLength(2)
  })

  it('records recursive backtracking', () => {
    const trace = generateTrieTrace(
      ['abc', 'abd'], 'ab', 'suggestions'
    )

    expect(
      trace.steps.filter(
        step => step.phase === 'collect-backtrack'
      )
    ).toHaveLength(2)
  })

  it('keeps every active path structurally valid', () => {
    const trace = generateTrieTrace(
      DEFAULT_TRIE_SKILLS,
      'ja',
      'suggestions'
    )

    for (const step of trace.steps) {
      if (step.activePath.length > 0) {
        expect(step.activePath[0]).toBe(0)
      }

      for (
        let index = 1;
        index < step.activePath.length;
        index++
      ) {
        const node =
          step.nodes[step.activePath[index]]

        expect(node.parentId)
          .toBe(step.activePath[index - 1])
      }
    }
  })

  it('keeps counters non-decreasing', () => {
    const trace = generateTrieTrace(
      DEFAULT_TRIE_SKILLS,
      'ja',
      'suggestions'
    )

    for (
      let index = 1;
      index < trace.steps.length;
      index++
    ) {
      const previous =
        trace.steps[index - 1].counters

      const current =
        trace.steps[index].counters

      for (const key of Object.keys(current) as
        (keyof typeof current)[]) {

        expect(current[key])
          .toBeGreaterThanOrEqual(previous[key])
      }
    }
  })

  it('does not mutate earlier node snapshots', () => {
    const trace = generateTrieTrace(
      ['abc', 'abd'], 'ab', 'suggestions'
    )

    expect(trace.steps[0].nodes).toHaveLength(1)

    expect(trace.steps[0].nodes[0].children)
      .toEqual({})
  })

  it('does not share mutable node children', () => {
    const trace = generateTrieTrace(
      ['abc'], 'abc', 'exact'
    )

    trace.nodes[0].children[120] = 999

    expect(
      trace.steps.at(-1)!.nodes[0].children[120]
    ).toBeUndefined()
  })

  it('does not share mutable counters', () => {
    const trace = generateTrieTrace(
      ['abc'], 'abc', 'exact'
    )

    trace.counters.nodesCreated = 999

    expect(
      trace.steps.at(-1)!.counters.nodesCreated
    ).toBe(3)
  })

  it('does not share mutable suggestions', () => {
    const trace = generateTrieTrace(
      ['abc'], 'a', 'suggestions'
    )

    trace.suggestions.push('invalid')

    expect(trace.steps.at(-1)!.suggestions)
      .toEqual(['abc'])
  })

  it('finishes with no active traversal', () => {
    const trace = generateTrieTrace(
      ['abc'], 'a', 'suggestions'
    )

    const finalStep = trace.steps.at(-1)!

    expect(finalStep.phase).toBe('complete')
    expect(finalStep.action).toBe('none')
    expect(finalStep.activeNodeId).toBeNull()
    expect(finalStep.activePath).toEqual([])
  })
})

// ==========================================
// 9. INPUT VALIDATION TESTS
// ==========================================

describe('Trie input validation', () => {
  it('accepts valid inputs', () => {
    expect(() =>
      validateTrieInputs(
        ['Java'], 'ja', 'prefix'
      )
    ).not.toThrow()
  })

  it('accepts an empty dictionary', () => {
    expect(() =>
      validateTrieInputs([], '', 'exact')
    ).not.toThrow()
  })

  it('rejects a non-array dictionary', () => {
    expect(() =>
      validateTrieInputs(
        null as unknown as string[],
        '',
        'exact'
      )
    ).toThrow()
  })

  it('rejects non-string dictionary entries', () => {
    expect(() =>
      validateTrieInputs(
        [123] as unknown as string[],
        '',
        'exact'
      )
    ).toThrow()
  })

  it('rejects more than 30 skills', () => {
    expect(() =>
      validateTrieInputs(
        Array(31).fill('java'),
        '',
        'exact'
      )
    ).toThrow()
  })

  it('rejects skills longer than 80 characters', () => {
    expect(() =>
      validateTrieInputs(
        ['a'.repeat(81)],
        '',
        'exact'
      )
    ).toThrow()
  })

  it('rejects a non-string query', () => {
    expect(() =>
      validateTrieInputs(
        [],
        123 as unknown as string,
        'exact'
      )
    ).toThrow()
  })

  it('rejects queries longer than 80 characters', () => {
    expect(() =>
      validateTrieInputs(
        [],
        'a'.repeat(81),
        'exact'
      )
    ).toThrow()
  })

  it('rejects unsupported query modes', () => {
    expect(() =>
      validateTrieInputs(
        [],
        '',
        'invalid' as TrieQueryMode
      )
    ).toThrow()
  })

  it('validates inputs before execution', () => {
    expect(() =>
      generateTrieTrace(
        Array(31).fill('java'),
        'ja',
        'prefix'
      )
    ).toThrow()
  })
})

// ==========================================
// 10. RANDOMIZED TESTING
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

function randomDataset(seed: number) {
  const random = createRandom(seed)

  const count = Math.floor(random() * 31)

  const skills: string[] = []

  for (let index = 0; index < count; index++) {
    let skill = SKILL_POOL[
      Math.floor(random() * SKILL_POOL.length)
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

    skills.push(skill)
  }

  let query = SKILL_POOL[
    Math.floor(random() * SKILL_POOL.length)
  ]

  if (random() < 0.6 && query.length > 0) {
    query = query.slice(
      0,
      Math.floor(random() * query.length) + 1
    )
  }

  if (random() < 0.3) {
    query = query.toUpperCase()
  }

  if (random() < 0.3) {
    query = ` ${query} `
  }

  return {
    skills,
    query,
  }
}

describe('Randomized Trie exact search', () => {
  for (let seed = 1; seed <= 40; seed++) {
    it(`matches reference search for seed ${seed}`, () => {
      const { skills, query } = randomDataset(seed)

      verifyTrace(skills, query, 'exact')
    })
  }
})

describe('Randomized Trie prefix search', () => {
  for (let seed = 41; seed <= 80; seed++) {
    it(`matches reference prefix for seed ${seed}`, () => {
      const { skills, query } = randomDataset(seed)

      verifyTrace(skills, query, 'prefix')
    })
  }
})

describe('Randomized Trie autocomplete', () => {
  for (let seed = 81; seed <= 120; seed++) {
    it(`matches reference suggestions for seed ${seed}`, () => {
      const { skills, query } = randomDataset(seed)

      verifyTrace(skills, query, 'suggestions')
    })
  }
})