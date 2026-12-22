// ==========================================
// CONFIGURATION
// ==========================================

export const TRIE_CHAR_COUNT = 128

export const MAX_TRIE_WORDS = 30
export const MAX_TRIE_WORD_LENGTH = 80

export const DEFAULT_TRIE_SKILLS = [
  'Java',
  'JavaScript',
  'Python',
  'PyTorch',
  'SQL',
  'SQLite',
  'React',
  'React Native',
  'C++',
  'C#',
  ' java ',
]

export const DEFAULT_TRIE_QUERY = 'ja'

// ==========================================
// TYPES
// ==========================================

export type TrieQueryMode =
  | 'exact'
  | 'prefix'
  | 'suggestions'

export type TrieAction =
  | 'none'
  | 'insert'
  | 'exact'
  | 'prefix'
  | 'suggestions'

export type TriePhase =
  | 'initialization'
  | 'normalize'
  | 'character-check'
  | 'node-created'
  | 'node-reused'
  | 'traverse'
  | 'word-marked'
  | 'duplicate'
  | 'ignored'
  | 'query-start'
  | 'missing-character'
  | 'end-check'
  | 'query-found'
  | 'query-not-found'
  | 'collect-visit'
  | 'suggestion-added'
  | 'collect-backtrack'
  | 'complete'

export interface TrieNode {
  id: number
  parentId: number | null
  character: string
  prefix: string
  depth: number
  isEnd: boolean
  children: Record<number, number>
}

export interface TrieCounters {
  insertionAttempts: number
  successfulInsertions: number
  duplicates: number
  ignoredInputs: number
  nodesCreated: number
  nodesReused: number
  characterChecks: number
  queryTraversals: number
  collectionVisits: number
  suggestionsFound: number
}

export interface TrieStep {
  nodes: TrieNode[]
  phase: TriePhase
  action: TrieAction
  operation: string
  description: string
  codeLine: string

  originalValue: string
  normalizedValue: string

  activeNodeId: number | null
  activePath: number[]
  activeCharacter: string | null
  characterIndex: number

  queryResult: boolean | null
  suggestions: string[]

  counters: TrieCounters
}

export interface TrieTrace {
  steps: TrieStep[]
  nodes: TrieNode[]
  storedWords: string[]
  normalizedQuery: string
  queryMode: TrieQueryMode
  queryResult: boolean
  suggestions: string[]
  totalNodes: number
  totalEdges: number
  totalWords: number
  maxDepth: number
  counters: TrieCounters
}

// ==========================================
// STRING NORMALIZATION
// ==========================================

export function normalizeTrieValue(
  value: string
): string {
  let result = ''

  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)

    if (code < TRIE_CHAR_COUNT) {
      result += value[index].toLowerCase()
    }
  }

  return result.replace(
    /^[ \t\n\r]+|[ \t\n\r]+$/g,
    ''
  )
}

// ==========================================
// INPUT VALIDATION
// ==========================================

export function validateTrieInputs(
  skills: string[],
  query: string,
  mode: TrieQueryMode
): void {
  if (!Array.isArray(skills)) {
    throw new Error(
      'Skill dictionary must be an array.'
    )
  }

  if (skills.length > MAX_TRIE_WORDS) {
    throw new Error(
      `Maximum ${MAX_TRIE_WORDS} skills are allowed.`
    )
  }

  for (const skill of skills) {
    if (typeof skill !== 'string') {
      throw new Error(
        'Every skill must be a string.'
      )
    }

    if (skill.length > MAX_TRIE_WORD_LENGTH) {
      throw new Error(
        `Skills cannot exceed ${MAX_TRIE_WORD_LENGTH} characters.`
      )
    }
  }

  if (typeof query !== 'string') {
    throw new Error(
      'Search query must be a string.'
    )
  }

  if (query.length > MAX_TRIE_WORD_LENGTH) {
    throw new Error(
      `Search query cannot exceed ${MAX_TRIE_WORD_LENGTH} characters.`
    )
  }

  if (
    mode !== 'exact' &&
    mode !== 'prefix' &&
    mode !== 'suggestions'
  ) {
    throw new Error(
      'Invalid Trie query mode.'
    )
  }
}

// ==========================================
// SNAPSHOT UTILITIES
// ==========================================

function cloneNodes(
  nodes: TrieNode[]
): TrieNode[] {
  return nodes.map(node => ({
    ...node,
    children: {
      ...node.children,
    },
  }))
}

function createCounters(): TrieCounters {
  return {
    insertionAttempts: 0,
    successfulInsertions: 0,
    duplicates: 0,
    ignoredInputs: 0,
    nodesCreated: 0,
    nodesReused: 0,
    characterChecks: 0,
    queryTraversals: 0,
    collectionVisits: 0,
    suggestionsFound: 0,
  }
}

// ==========================================
// MAIN EXECUTION TRACE
// ==========================================

export function generateTrieTrace(
  skills: string[],
  query: string,
  mode: TrieQueryMode = 'exact'
): TrieTrace {
  validateTrieInputs(skills, query, mode)

  const nodes: TrieNode[] = [
    {
      id: 0,
      parentId: null,
      character: '',
      prefix: '',
      depth: 0,
      isEnd: false,
      children: {},
    },
  ]

  Object.freeze(nodes[0].children)
  Object.freeze(nodes[0])

  const steps: TrieStep[] = []
  const storedWords: string[] = []
  const suggestions: string[] = []

  const counters = createCounters()

  let action: TrieAction = 'none'

  let originalValue = ''
  let normalizedValue = ''

  let activeNodeId: number | null = 0
  let activePath: number[] = [0]

  let activeCharacter: string | null = null
  let characterIndex = -1

  let queryResult: boolean | null = null

  let maxDepth = 0

  // Cached immutable tree snapshot.
  let cachedSnapshot: TrieNode[] | null = null

  // Rebuild the snapshot only when the tree changes.
  function getNodeSnapshot(): TrieNode[] {
    if (cachedSnapshot === null) {
      cachedSnapshot = nodes.slice()

      Object.freeze(cachedSnapshot)
    }

    return cachedSnapshot
  }

  function invalidateSnapshot() {
    cachedSnapshot = null
  }

  // ========================================
  // RECORD EXECUTION SNAPSHOT
  // ========================================

  function recordStep(
    phase: TriePhase,
    operation: string,
    description: string,
    codeLine: string
  ) {
    steps.push({
      nodes: getNodeSnapshot(),

      phase,
      action,
      operation,
      description,
      codeLine,

      originalValue,
      normalizedValue,

      activeNodeId,
      activePath: [...activePath],
      activeCharacter,
      characterIndex,

      queryResult,

      suggestions: [...suggestions],

      counters: {
        ...counters,
      },
    })
  }

  // ========================================
  // RESET ACTIVE OPERATION
  // ========================================

  function resetOperation(
    value: string,
    nextAction: TrieAction
  ) {
    action = nextAction

    originalValue = value
    normalizedValue = ''

    activeNodeId = 0
    activePath = [0]

    activeCharacter = null
    characterIndex = -1
  }

  // ========================================
  // NORMALIZATION STEP
  // ========================================

  function normalizeCurrentValue() {
    normalizedValue =
      normalizeTrieValue(originalValue)

    recordStep(
      'normalize',
      'Normalize input',
      `Convert ${JSON.stringify(originalValue)} to ${JSON.stringify(normalizedValue)}.`,
      'skill = normalize(skill);'
    )
  }

  // ========================================
  // CREATE A CHILD NODE
  // ========================================

  function createNode(
    parentId: number,
    character: string
  ): number {
    const parent = nodes[parentId]

    const id = nodes.length

    const node: TrieNode = {
      id,
      parentId,
      character,
      prefix: parent.prefix + character,
      depth: parent.depth + 1,
      isEnd: false,
      children: {},
    }

    // Freeze the new node before sharing it.
    Object.freeze(node.children)
    Object.freeze(node)

    nodes.push(node)

    // Copy only the modified parent.
    const updatedParent: TrieNode = {
      ...parent,
      children: {
        ...parent.children,
        [character.charCodeAt(0)]: id,
      },
    }

    Object.freeze(updatedParent.children)
    Object.freeze(updatedParent)

    nodes[parentId] = updatedParent

    invalidateSnapshot()

    counters.nodesCreated++

    maxDepth = Math.max(
      maxDepth,
      node.depth
    )

    return id
  }

  // ========================================
  // INSERT SKILL
  // ========================================

  function insertSkill(skill: string) {
    resetOperation(skill, 'insert')

    counters.insertionAttempts++

    normalizeCurrentValue()

    if (normalizedValue === '') {
      counters.ignoredInputs++

      recordStep(
        'ignored',
        'Ignore empty skill',
        'The normalized skill is empty, so nothing is inserted.',
        'if (skill.empty()) return;'
      )

      return
    }

    let currentId = 0

    for (
      let index = 0;
      index < normalizedValue.length;
      index++
    ) {
      const character = normalizedValue[index]
      const ascii = character.charCodeAt(0)

      activeCharacter = character
      characterIndex = index
      activeNodeId = currentId

      counters.characterChecks++

      recordStep(
        'character-check',
        'Check child character',
        `Check ASCII slot ${ascii} for ${JSON.stringify(character)}.`,
        'if (current->children[index] == nullptr)'
      )

      let childId =
        nodes[currentId].children[ascii]

      if (childId === undefined) {
        childId = createNode(
          currentId,
          character
        )

        activeNodeId = childId
        activePath.push(childId)

        recordStep(
          'node-created',
          'Create character node',
          `Create a new node for prefix ${JSON.stringify(nodes[childId].prefix)}.`,
          'current->children[index] = new TrieNode();'
        )
      } else {
        counters.nodesReused++

        activeNodeId = childId
        activePath.push(childId)

        recordStep(
          'node-reused',
          'Reuse existing node',
          `The character already exists. Reuse prefix ${JSON.stringify(nodes[childId].prefix)}.`,
          'current = current->children[index];'
        )
      }

      currentId = childId

      recordStep(
        'traverse',
        'Move to child node',
        `Continue along prefix ${JSON.stringify(nodes[currentId].prefix)}.`,
        'current = current->children[index];'
      )
    }

    activeCharacter = null

    if (nodes[currentId].isEnd) {
      counters.duplicates++

      recordStep(
        'duplicate',
        'Skill already exists',
        `${JSON.stringify(normalizedValue)} is already a complete stored word.`,
        'current->isEnd = true;'
      )

      return
    }

    // Replace the node instead of mutating
    // an existing historical snapshot.
    const terminalNode: TrieNode = {
      ...nodes[currentId],
      isEnd: true,
    }

    Object.freeze(terminalNode)

    nodes[currentId] = terminalNode

    invalidateSnapshot()

    storedWords.push(normalizedValue)

    counters.successfulInsertions++

    recordStep(
      'word-marked',
      'Mark end of word',
      `${JSON.stringify(normalizedValue)} is now a complete stored skill.`,
      'current->isEnd = true;'
    )
  }

  // ========================================
  // TRAVERSE QUERY PATH
  // ========================================

  function traverseQuery(): number | null {
    let currentId = 0

    for (
      let index = 0;
      index < normalizedValue.length;
      index++
    ) {
      const character = normalizedValue[index]
      const ascii = character.charCodeAt(0)

      activeCharacter = character
      characterIndex = index
      activeNodeId = currentId

      counters.characterChecks++

      recordStep(
        'character-check',
        'Check query character',
        `Look for ${JSON.stringify(character)} in ASCII slot ${ascii}.`,
        'if (current->children[index] == nullptr)'
      )

      const childId =
        nodes[currentId].children[ascii]

      if (childId === undefined) {
        queryResult = false

        recordStep(
          'missing-character',
          'Character not found',
          `The required character path does not exist.`,
          'return false; // or empty suggestions'
        )

        return null
      }

      currentId = childId

      activeNodeId = currentId
      activePath.push(currentId)

      counters.queryTraversals++

      recordStep(
        'traverse',
        'Follow character path',
        `Reached prefix ${JSON.stringify(nodes[currentId].prefix)}.`,
        'current = current->children[index];'
      )
    }

    activeCharacter = null

    return currentId
  }

  // ========================================
  // RECURSIVE AUTOCOMPLETE COLLECTION
  // ========================================

  function collectWords(
    nodeId: number,
    path: number[]
  ) {
    const node = nodes[nodeId]

    activeNodeId = nodeId
    activePath = [...path]

    activeCharacter = node.character || null

    counters.collectionVisits++

    recordStep(
      'collect-visit',
      'Visit Trie node',
      `Inspect prefix ${JSON.stringify(node.prefix)} for a complete word.`,
      'collectWords(node, current, results);'
    )

    if (node.isEnd) {
      suggestions.push(node.prefix)

      counters.suggestionsFound++

      recordStep(
        'suggestion-added',
        'Collect matching skill',
        `Add ${JSON.stringify(node.prefix)} to the autocomplete results.`,
        'results.push_back(current);'
      )
    }

    // Match the original C++ loop:
    // for (int i = 0; i < 128; i++)

    for (
      let ascii = 0;
      ascii < TRIE_CHAR_COUNT;
      ascii++
    ) {
      const childId = node.children[ascii]

      if (childId === undefined) {
        continue
      }

      collectWords(
        childId,
        [...path, childId]
      )

      activeNodeId = nodeId
      activePath = [...path]

      activeCharacter =
        node.character || null

      recordStep(
        'collect-backtrack',
        'Backtrack to parent',
        `Return to prefix ${JSON.stringify(node.prefix)} and continue collecting.`,
        'collectWords(node->children[i], current + (char)i, results);'
      )
    }
  }

  // ========================================
  // EXECUTE SELECTED QUERY
  // ========================================

  function executeQuery() {
    resetOperation(query, mode)

    recordStep(
      'query-start',
      'Start Trie query',
      `Begin ${mode} operation.`,
      'TrieNode* current = root;'
    )

    normalizeCurrentValue()

    if (normalizedValue === '') {
      queryResult = false

      recordStep(
        'query-not-found',
        'Empty query',
        'An empty normalized query is rejected by the C++ Trie.',
        'if (prefix.empty()) return;'
      )

      return
    }

    const targetId = traverseQuery()

    if (targetId === null) {
      recordStep(
        'query-not-found',
        'Query unsuccessful',
        'The requested character path could not be completed.',
        'return false; // or empty suggestions'
      )

      return
    }

    // ======================================
    // EXACT SEARCH
    // ======================================

    if (mode === 'exact') {
      recordStep(
        'end-check',
        'Check end-of-word marker',
        'A complete character path is not enough. The final node must represent a stored word.',
        'return current->isEnd;'
      )

      queryResult = nodes[targetId].isEnd

      recordStep(
        queryResult
          ? 'query-found'
          : 'query-not-found',

        queryResult
          ? 'Exact skill found'
          : 'Exact skill not found',

        queryResult
          ? `${JSON.stringify(normalizedValue)} is a complete stored skill.`
          : 'The path exists, but the final node is not marked as a complete word.',

        'return current->isEnd;'
      )

      return
    }

    // ======================================
    // PREFIX SEARCH
    // ======================================

    if (mode === 'prefix') {
      queryResult = true

      recordStep(
        'query-found',
        'Prefix found',
        `The complete path for ${JSON.stringify(normalizedValue)} exists.`,
        'return true;'
      )

      return
    }

    // ======================================
    // AUTOCOMPLETE SUGGESTIONS
    // ======================================

    collectWords(
      targetId,
      [...activePath]
    )

    queryResult = suggestions.length > 0

    recordStep(
      queryResult
        ? 'query-found'
        : 'query-not-found',

      'Autocomplete collection finished',

      `${suggestions.length} matching skills were collected in ASCII order.`,

      'return suggestions;'
    )
  }

  // ========================================
  // INITIALIZATION
  // ========================================

  recordStep(
    'initialization',
    'Initialize Trie',
    'Create an empty root node with 128 available ASCII child slots.',
    'root = new TrieNode();'
  )

  // ========================================
  // BUILD DICTIONARY
  // ========================================

  for (const skill of skills) {
    insertSkill(skill)
  }

  // ========================================
  // RUN QUERY
  // ========================================

  executeQuery()

  // ========================================
  // FINAL SNAPSHOT
  // ========================================

  action = 'none'

  activeNodeId = null
  activePath = []
  activeCharacter = null
  characterIndex = -1

  recordStep(
    'complete',
    'Trie execution complete',
    'Dictionary construction and the selected query operation have finished.',
    '// Execution complete'
  )

  return {
    steps,

    nodes: cloneNodes(nodes),

    storedWords: [...storedWords],

    normalizedQuery:
      normalizeTrieValue(query),

    queryMode: mode,

    queryResult: queryResult === true,

    suggestions: [...suggestions],

    totalNodes: nodes.length,

    totalEdges: nodes.length - 1,

    totalWords: storedWords.length,

    maxDepth,

    counters: {
      ...counters,
    },
  }
}
