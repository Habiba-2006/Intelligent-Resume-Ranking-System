import { describe, it, expect } from 'vitest'

import { performance } from 'node:perf_hooks'

import {
  generateTrieTrace,
  DEFAULT_TRIE_SKILLS,
  MAX_TRIE_WORDS,
  MAX_TRIE_WORD_LENGTH,
} from '../../src/algorithms/trie'

import type {
  TrieTrace,
  TrieQueryMode,
  TrieNode,
} from '../../src/algorithms/trie'

// ==========================================
// PERFORMANCE HELPERS
// ==========================================

function analyzeSnapshots(trace: TrieTrace) {

  const uniqueSnapshots = new Set<TrieNode[]>()

  const uniqueNodes = new Set<TrieNode>()

  let totalNodeReferences = 0

  for (const step of trace.steps) {

    uniqueSnapshots.add(step.nodes)

    totalNodeReferences += step.nodes.length

    for (const node of step.nodes) {
      uniqueNodes.add(node)
    }
  }

  let storedNodeReferences = 0

  for (const snapshot of uniqueSnapshots) {
    storedNodeReferences += snapshot.length
  }

  const reduction =
    totalNodeReferences === 0
      ? 0
      : (
          1 -
          uniqueNodes.size / totalNodeReferences
        ) * 100

  return {
    totalSteps: trace.steps.length,
    finalNodes: trace.totalNodes,
    uniqueSnapshots: uniqueSnapshots.size,
    uniqueNodeObjects: uniqueNodes.size,
    totalNodeReferences,
    storedNodeReferences,
    reduction,
  }
}

// ==========================================
// MAXIMUM INPUT DATASETS
// ==========================================

function createIndependentSkills() {

  const alphabet =
    'abcdefghijklmnopqrstuvwxyz0123'

  return Array.from(
    { length: MAX_TRIE_WORDS },
    (_, index) =>
      alphabet[index].repeat(
        MAX_TRIE_WORD_LENGTH
      )
  )
}

function createSharedPrefixSkills() {

  return Array.from(
    { length: MAX_TRIE_WORDS },
    (_, index) =>
      'a'.repeat(78) +
      String(index).padStart(2, '0')
  )
}

function createLargeAutocompleteSkills() {

  const alphabet =
    'abcdefghijklmnopqrstuvwxyz0123'

  return Array.from(
    { length: MAX_TRIE_WORDS },
    (_, index) =>
      'a' +
      alphabet[index].repeat(79)
  )
}

// ==========================================
// STRESS TEST HELPER
// ==========================================

function runStressTest(
  label: string,
  skills: string[],
  query: string,
  mode: TrieQueryMode
) {

  const memoryBefore =
    process.memoryUsage().heapUsed

  const start = performance.now()

  const trace = generateTrieTrace(
    skills,
    query,
    mode
  )

  const duration =
    performance.now() - start

  const memoryAfter =
    process.memoryUsage().heapUsed

  const statistics =
    analyzeSnapshots(trace)

  console.log(`\n${label}`)

  console.log(
    'Dictionary entries:',
    skills.length
  )

  console.log(
    'Final Trie nodes:',
    statistics.finalNodes
  )

  console.log(
    'Execution steps:',
    statistics.totalSteps
  )

  console.log(
    'Unique tree snapshots:',
    statistics.uniqueSnapshots
  )

  console.log(
    'Unique historical node objects:',
    statistics.uniqueNodeObjects
  )

  console.log(
    'Original deep-copy node count estimate:',
    statistics.totalNodeReferences
  )

  console.log(
    'Stored snapshot array references:',
    statistics.storedNodeReferences
  )

  console.log(
    'Node object reduction:',
    `${statistics.reduction.toFixed(2)}%`
  )

  console.log(
    'Trace generation time:',
    `${duration.toFixed(2)} ms`
  )

  console.log(
    'Observed heap change:',
    `${
      (
        (memoryAfter - memoryBefore) /
        1024 /
        1024
      ).toFixed(2)
    } MB`
  )

  expect(
    statistics.uniqueNodeObjects
  ).toBeLessThanOrEqual(
    1 +
    trace.counters.nodesCreated * 2 +
    trace.counters.successfulInsertions
  )

  expect(
    statistics.uniqueSnapshots
  ).toBeLessThanOrEqual(
    1 +
    trace.counters.nodesCreated +
    trace.counters.successfulInsertions
  )

  expect(
    trace.steps.at(-1)!.phase
  ).toBe('complete')

  expect(
    trace.steps.at(-1)!.nodes
  ).toEqual(trace.nodes)

  return {
    trace,
    statistics,
    duration,
  }
}

// ==========================================
// 1. STRUCTURAL SHARING TESTS
// ==========================================

describe('Trie structural sharing', () => {

  it('reuses snapshots when the tree does not change', () => {

    const trace = generateTrieTrace(
      ['abc'],
      'abc',
      'exact'
    )

    expect(
      trace.steps[0].nodes
    ).toBe(trace.steps[1].nodes)
  })

  it('creates a new snapshot when a node is inserted', () => {

    const trace = generateTrieTrace(
      ['abc'],
      'abc',
      'exact'
    )

    const createdIndex =
      trace.steps.findIndex(
        step => step.phase === 'node-created'
      )

    expect(
      trace.steps[createdIndex].nodes
    ).not.toBe(
      trace.steps[createdIndex - 1].nodes
    )
  })

  it('reuses unchanged nodes across snapshots', () => {

    const trace = generateTrieTrace(
      ['abc', 'xyz'],
      'abc',
      'exact'
    )

    const before = trace.steps.find(
      step =>
        step.phase === 'word-marked' &&
        step.normalizedValue === 'abc'
    )!

    const after = trace.steps.at(-1)!

    const abcNode = before.nodes.find(
      node => node.prefix === 'abc'
    )!

    expect(
      after.nodes[abcNode.id]
    ).toBe(abcNode)
  })

  it('copies a parent when adding a child', () => {

    const trace = generateTrieTrace(
      ['a'],
      'a',
      'exact'
    )

    const initialRoot =
      trace.steps[0].nodes[0]

    const finalRoot =
      trace.steps.at(-1)!.nodes[0]

    expect(initialRoot).not.toBe(finalRoot)

    expect(initialRoot.children).toEqual({})

    expect(
      finalRoot.children[97]
    ).toBe(1)
  })

  it('copies a node when marking a complete word', () => {

    const trace = generateTrieTrace(
      ['abc'],
      'abc',
      'exact'
    )

    const markedIndex =
      trace.steps.findIndex(
        step => step.phase === 'word-marked'
      )

    const before =
      trace.steps[markedIndex - 1].nodes[3]

    const after =
      trace.steps[markedIndex].nodes[3]

    expect(before).not.toBe(after)

    expect(before.isEnd).toBe(false)

    expect(after.isEnd).toBe(true)
  })

  it('reuses tree snapshots during exact search', () => {

    const trace = generateTrieTrace(
      ['Python'],
      'python',
      'exact'
    )

    const queryStart =
      trace.steps.findIndex(
        step => step.phase === 'query-start'
      )

    const querySteps =
      trace.steps.slice(queryStart)

    const firstSnapshot =
      querySteps[0].nodes

    for (const step of querySteps) {
      expect(step.nodes).toBe(firstSnapshot)
    }
  })

  it('reuses tree snapshots during autocomplete', () => {

    const trace = generateTrieTrace(
      ['Java', 'JavaScript'],
      'ja',
      'suggestions'
    )

    const queryStart =
      trace.steps.findIndex(
        step => step.phase === 'query-start'
      )

    const querySteps =
      trace.steps.slice(queryStart)

    const firstSnapshot =
      querySteps[0].nodes

    for (const step of querySteps) {
      expect(step.nodes).toBe(firstSnapshot)
    }
  })
})

// ==========================================
// 2. SNAPSHOT IMMUTABILITY TESTS
// ==========================================

describe('Trie snapshot immutability', () => {

  it('freezes historical snapshot arrays', () => {

    const trace = generateTrieTrace(
      ['abc'],
      'a',
      'prefix'
    )

    for (const step of trace.steps) {
      expect(
        Object.isFrozen(step.nodes)
      ).toBe(true)
    }
  })

  it('freezes historical node objects', () => {

    const trace = generateTrieTrace(
      ['abc', 'abd'],
      'a',
      'suggestions'
    )

    for (const step of trace.steps) {

      for (const node of step.nodes) {

        expect(
          Object.isFrozen(node)
        ).toBe(true)
      }
    }
  })

  it('freezes historical child mappings', () => {

    const trace = generateTrieTrace(
      ['abc'],
      'abc',
      'exact'
    )

    for (const step of trace.steps) {

      for (const node of step.nodes) {

        expect(
          Object.isFrozen(node.children)
        ).toBe(true)
      }
    }
  })

  it('prevents mutation of historical nodes', () => {

    const trace = generateTrieTrace(
      ['abc'],
      'abc',
      'exact'
    )

    const root =
      trace.steps[0].nodes[0]

    expect(() => {
      root.isEnd = true
    }).toThrow()

    expect(root.isEnd).toBe(false)
  })

  it('prevents mutation of historical children', () => {

    const trace = generateTrieTrace(
      ['abc'],
      'abc',
      'exact'
    )

    const root =
      trace.steps[0].nodes[0]

    expect(() => {
      root.children[120] = 999
    }).toThrow()

    expect(root.children).toEqual({})
  })

  it('keeps final returned nodes independently mutable', () => {

    const trace = generateTrieTrace(
      ['abc'],
      'abc',
      'exact'
    )

    expect(
      Object.isFrozen(trace.nodes)
    ).toBe(false)

    expect(
      Object.isFrozen(trace.nodes[0])
    ).toBe(false)

    trace.nodes[0].children[120] = 999

    expect(
      trace.steps.at(-1)!.nodes[0].children[120]
    ).toBeUndefined()
  })

  it('preserves earlier snapshots after later insertions', () => {

    const trace = generateTrieTrace(
      ['a', 'ab', 'abc'],
      'a',
      'suggestions'
    )

    const firstWord = trace.steps.find(
      step =>
        step.phase === 'word-marked' &&
        step.normalizedValue === 'a'
    )!

    expect(firstWord.nodes).toHaveLength(2)

    expect(
      firstWord.nodes[1].children
    ).toEqual({})

    expect(trace.totalNodes).toBe(4)
  })
})

// ==========================================
// 3. MAXIMUM INPUT STRESS TESTS
// ==========================================

describe('Trie maximum input performance', () => {

  it('optimizes the default demonstration dataset', () => {

    const { trace, statistics } =
      runStressTest(
        'DEFAULT DATASET',
        DEFAULT_TRIE_SKILLS,
        'ja',
        'suggestions'
      )

    expect(trace.totalWords).toBe(10)

    expect(trace.suggestions).toEqual([
      'java',
      'javascript',
    ])

    expect(
      statistics.reduction
    ).toBeGreaterThan(90)
  })

  it('handles 30 independent 80-character skills', () => {

    const skills =
      createIndependentSkills()

    const { trace } = runStressTest(
      'MAXIMUM INDEPENDENT BRANCHES',
      skills,
      skills[29],
      'exact'
    )

    expect(skills).toHaveLength(30)

    expect(
      skills.every(
        skill => skill.length === 80
      )
    ).toBe(true)

    expect(trace.totalNodes).toBe(2401)

    expect(trace.totalEdges).toBe(2400)

    expect(trace.totalWords).toBe(30)

    expect(trace.maxDepth).toBe(80)

    expect(trace.queryResult).toBe(true)

    expect(
      trace.counters.nodesReused
    ).toBe(0)
  })

  it('handles 30 long skills sharing a prefix', () => {

    const skills =
      createSharedPrefixSkills()

    const { trace } = runStressTest(
      'MAXIMUM SHARED PREFIXES',
      skills,
      'a'.repeat(78),
      'suggestions'
    )

    expect(trace.totalNodes).toBe(112)

    expect(trace.totalWords).toBe(30)

    expect(trace.suggestions)
      .toEqual([...skills].sort())

    expect(trace.maxDepth).toBe(80)

    expect(
      trace.counters.nodesReused
    ).toBe(2289)
  })

  it('handles a large autocomplete subtree', () => {

    const skills =
      createLargeAutocompleteSkills()

    const { trace } = runStressTest(
      'MAXIMUM AUTOCOMPLETE SUBTREE',
      skills,
      'a',
      'suggestions'
    )

    expect(trace.totalNodes).toBe(2372)

    expect(trace.totalWords).toBe(30)

    expect(trace.suggestions)
      .toEqual([...skills].sort())

    expect(
      trace.counters.collectionVisits
    ).toBe(2371)
  })

  it('handles maximum-length duplicate inputs', () => {

    const word = 'a'.repeat(80)

    const skills = Array(30).fill(word)

    const { trace } = runStressTest(
      'MAXIMUM DUPLICATE INPUTS',
      skills,
      word,
      'exact'
    )

    expect(trace.totalNodes).toBe(81)

    expect(trace.totalWords).toBe(1)

    expect(
      trace.counters.duplicates
    ).toBe(29)

    expect(
      trace.counters.nodesReused
    ).toBe(2320)

    expect(trace.queryResult).toBe(true)
  })

  it('handles a missing maximum-length query', () => {

    const skills =
      createIndependentSkills()

    const query =
      'a'.repeat(79) + 'b'

    const { trace } = runStressTest(
      'MAXIMUM LENGTH FAILED QUERY',
      skills,
      query,
      'exact'
    )

    expect(trace.queryResult).toBe(false)

    expect(
      trace.counters.queryTraversals
    ).toBe(79)

    expect(trace.totalNodes).toBe(2401)
  })
})