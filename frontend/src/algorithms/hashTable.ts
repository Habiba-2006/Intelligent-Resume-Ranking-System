// ==========================================
// HASH TABLE CONFIGURATION
// ==========================================

export const HASH_TABLE_SIZE = 101

export const HASH_MULTIPLIER = 31

export const DEFAULT_CANDIDATE_SKILLS = [
  'Python',
  'SQL',
  'Git',
  'FastAPI',
  'Docker',
  ' python ',
  'aa',
  'di',
]

export const DEFAULT_REQUIRED_SKILLS = [
  'Python',
  'SQL',
  'Git',
  'React',
  'Docker',
  'Java',
]

// ==========================================
// TYPE DEFINITIONS
// ==========================================

export type HashPhase =
  | 'initialization'
  | 'normalize'
  | 'hash-calculation'
  | 'bucket-selection'
  | 'chain-comparison'
  | 'collision'
  | 'insertion'
  | 'duplicate'
  | 'ignored'
  | 'search-start'
  | 'search-found'
  | 'search-missing'
  | 'complete'

export type HashAction =
  | 'none'
  | 'insert'
  | 'search'

export interface HashCounters {
  insertionAttempts: number
  successfulInsertions: number
  duplicates: number
  collisions: number
  searches: number
  successfulSearches: number
  unsuccessfulSearches: number
  hashCalculations: number
  chainComparisons: number
  ignoredInputs: number
}

export interface HashCalculation {
  character: string
  ascii: number
  previousHash: number
  currentHash: number
  characterIndex: number
}

export interface HashStep {
  buckets: string[][]

  phase: HashPhase
  action: HashAction

  operation: string
  description: string
  codeLine: string

  originalValue: string
  normalizedValue: string

  activeBucket: number | null
  activeChainIndex: number | null

  calculations: HashCalculation[]
  currentHash: number

  matchedSkills: string[]
  missingSkills: string[]

  processedRequirements: number
  totalRequirements: number

  counters: HashCounters
}

export interface HashTrace {
  steps: HashStep[]
  buckets: string[][]

  matchedSkills: string[]
  missingSkills: string[]

  totalRequirements: number
  matchPercentage: number | null

  occupiedBuckets: number
  longestChain: number
  loadFactor: number

  counters: HashCounters
}

// ==========================================
// NORMALIZATION
// Mirrors C++ HashTable::normalize
// ==========================================

export function normalizeHashValue(
  value: string
): string {
  let result = ''

  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)

    if (code < 128) {
      result += value[i].toLowerCase()
    }
  }

  return result.replace(
    /^[ \t\n\r]+|[ \t\n\r]+$/g,
    ''
  )
}

// ==========================================
// POLYNOMIAL HASH FUNCTION
// ==========================================

export function calculateHash(
  value: string
): number {
  const normalized =
    normalizeHashValue(value)

  let hash = 0

  for (
    let i = 0;
    i < normalized.length;
    i++
  ) {
    hash = (
      hash * HASH_MULTIPLIER +
      normalized.charCodeAt(i)
    ) % HASH_TABLE_SIZE
  }

  return hash
}

// ==========================================
// INPUT VALIDATION
// ==========================================

function validateHashInputs(
  values: string[],
  label: string
): void {
  if (!Array.isArray(values)) {
    throw new Error(
      `${label} must be an array.`
    )
  }

  if (values.length > 30) {
    throw new Error(
      `${label} cannot contain more than 30 entries.`
    )
  }

  for (const value of values) {
    if (typeof value !== 'string') {
      throw new Error(
        `${label} must contain only strings.`
      )
    }

    if (value.length > 80) {
      throw new Error(
        'Each skill must contain no more than 80 characters.'
      )
    }
  }
}

// ==========================================
// GENERATE HASH TABLE EXECUTION TRACE
// ==========================================

export function generateHashTableTrace(
  candidateSkills: string[],
  requiredSkills: string[]
): HashTrace {
  validateHashInputs(
    candidateSkills,
    'Candidate skills'
  )

  validateHashInputs(
    requiredSkills,
    'Required skills'
  )

  // Create 101 independent bucket arrays.

  const buckets: string[][] = Array.from(
    { length: HASH_TABLE_SIZE },
    () => []
  )

  const steps: HashStep[] = []

  const matchedSkills: string[] = []
  const missingSkills: string[] = []

  const counters: HashCounters = {
    insertionAttempts: 0,
    successfulInsertions: 0,
    duplicates: 0,
    collisions: 0,
    searches: 0,
    successfulSearches: 0,
    unsuccessfulSearches: 0,
    hashCalculations: 0,
    chainComparisons: 0,
    ignoredInputs: 0,
  }

  // Deduplicate normalized requirements
  // for the skill matching percentage.

  const uniqueRequirements = [
    ...new Set(
      requiredSkills
        .map(normalizeHashValue)
        .filter(value => value !== '')
    ),
  ]

  const totalRequirements =
    uniqueRequirements.length

  let action: HashAction = 'none'

  let originalValue = ''
  let normalizedValue = ''

  let activeBucket: number | null = null

  let activeChainIndex: number | null = null

  let calculations: HashCalculation[] = []

  let currentHash = 0

  let processedRequirements = 0

  // ========================================
  // SAVE INDEPENDENT EXECUTION SNAPSHOT
  // ========================================

  function recordStep(
    phase: HashPhase,
    operation: string,
    description: string,
    codeLine: string
  ): void {
    steps.push({
      buckets: buckets.map(
        bucket => [...bucket]
      ),

      phase,
      action,

      operation,
      description,
      codeLine,

      originalValue,
      normalizedValue,

      activeBucket,
      activeChainIndex,

      calculations: calculations.map(
        calculation => ({
          ...calculation,
        })
      ),

      currentHash,

      matchedSkills: [...matchedSkills],
      missingSkills: [...missingSkills],

      processedRequirements,
      totalRequirements,

      counters: { ...counters },
    })
  }

  // ========================================
  // RESET ACTIVE OPERATION
  // ========================================

  function resetOperation(
    value: string,
    nextAction: HashAction
  ): void {
    action = nextAction

    originalValue = value
    normalizedValue = ''

    activeBucket = null
    activeChainIndex = null

    calculations = []
    currentHash = 0
  }

  // ========================================
  // NORMALIZE CURRENT VALUE
  // ========================================

  function normalizeCurrentValue(): void {
    normalizedValue =
      normalizeHashValue(originalValue)

    recordStep(
      'normalize',

      'Normalize skill',

      `Normalize "${originalValue}" to "${normalizedValue}" by converting ASCII letters to lowercase, removing non-ASCII characters and trimming supported whitespace.`,

      'value = normalize(value);'
    )
  }

  // ========================================
  // TRACE CHARACTER-BY-CHARACTER HASHING
  // ========================================

  function traceHashCalculation(): number {
    currentHash = 0
    calculations = []

    for (
      let i = 0;
      i < normalizedValue.length;
      i++
    ) {
      const character =
        normalizedValue[i]

      const ascii =
        normalizedValue.charCodeAt(i)

      const previousHash =
        currentHash

      currentHash = (
        previousHash * HASH_MULTIPLIER +
        ascii
      ) % HASH_TABLE_SIZE

      calculations.push({
        character,
        ascii,
        previousHash,
        currentHash,
        characterIndex: i,
      })

      counters.hashCalculations++

      recordStep(
        'hash-calculation',

        `Hash character ${i + 1}`,

        `Character "${character}" has ASCII value ${ascii}. (${previousHash} × 31 + ${ascii}) mod 101 = ${currentHash}.`,

        'hash = (hash * 31 + ch) % SIZE;'
      )
    }

    activeBucket = currentHash

    recordStep(
      'bucket-selection',

      `Select bucket ${currentHash}`,

      `The final hash of "${normalizedValue}" is ${currentHash}. Access bucket ${currentHash}.`,

      'int index = hashFunction(value);'
    )

    return currentHash
  }

  // ========================================
  // INSERT CANDIDATE SKILL
  // Mirrors C++ HashTable::insert
  // ========================================

  function insert(value: string): void {
    resetOperation(value, 'insert')

    counters.insertionAttempts++

    normalizeCurrentValue()

    if (normalizedValue === '') {
      counters.ignoredInputs++

      recordStep(
        'ignored',

        'Ignore empty skill',

        'The normalized value is empty, so nothing is inserted.',

        'if (value.empty()) return;'
      )

      return
    }

    const index =
      traceHashCalculation()

    const bucket = buckets[index]

    // Search the existing chain
    // to prevent duplicate entries.

    for (
      let i = 0;
      i < bucket.length;
      i++
    ) {
      activeChainIndex = i

      counters.chainComparisons++

      recordStep(
        'chain-comparison',

        'Check existing entry',

        `Compare "${normalizedValue}" with "${bucket[i]}" in bucket ${index}.`,

        'if (existing == value)'
      )

      if (bucket[i] === normalizedValue) {
        counters.duplicates++

        recordStep(
          'duplicate',

          'Duplicate prevented',

          `"${normalizedValue}" already exists in bucket ${index}. No new entry is inserted.`,

          'if (existing == value) return;'
        )

        return
      }
    }

    // A collision occurs when a distinct
    // value is inserted into an occupied bucket.

    if (bucket.length > 0) {
      counters.collisions++

      activeChainIndex = null

      recordStep(
        'collision',

        'Hash collision detected',

        `Bucket ${index} already contains ${bucket.length} distinct value(s). Separate chaining allows another value to be stored in the same bucket.`,

        'table[index].push_back(value);'
      )
    }

    bucket.push(normalizedValue)

    activeChainIndex =
      bucket.length - 1

    counters.successfulInsertions++

    recordStep(
      'insertion',

      'Insert skill',

      `Store "${normalizedValue}" in bucket ${index} at chain position ${activeChainIndex}.`,

      'table[index].push_back(value);'
    )
  }

  // ========================================
  // SEARCH REQUIRED SKILL
  // Mirrors C++ HashTable::search
  // ========================================

  function search(value: string): boolean {
    resetOperation(value, 'search')

    counters.searches++

    recordStep(
      'search-start',

      'Search required skill',

      `Check whether the candidate possesses "${value}".`,

      'bool search(string value)'
    )

    normalizeCurrentValue()

    if (normalizedValue === '') {
      counters.ignoredInputs++

      counters.unsuccessfulSearches++

      recordStep(
        'ignored',

        'Ignore empty search',

        'An empty normalized search value cannot match a stored skill.',

        'if (value.empty()) return false;'
      )

      return false
    }

    const index =
      traceHashCalculation()

    const bucket = buckets[index]

    for (
      let i = 0;
      i < bucket.length;
      i++
    ) {
      activeChainIndex = i

      counters.chainComparisons++

      recordStep(
        'chain-comparison',

        'Compare chain entry',

        `Compare required skill "${normalizedValue}" with stored skill "${bucket[i]}".`,

        'if (existing == value)'
      )

      if (bucket[i] === normalizedValue) {
        counters.successfulSearches++

        matchedSkills.push(
          normalizedValue
        )

        processedRequirements++

        recordStep(
          'search-found',

          'Exact skill match found',

          `"${normalizedValue}" exists in bucket ${index}. The required skill is matched.`,

          'if (existing == value) return true;'
        )

        return true
      }
    }

    activeChainIndex = null

    counters.unsuccessfulSearches++

    missingSkills.push(
      normalizedValue
    )

    processedRequirements++

    recordStep(
      'search-missing',

      'Required skill not found',

      bucket.length === 0

        ? `Bucket ${index} is empty. "${normalizedValue}" is missing.`

        : `Bucket ${index} contains no exact match for "${normalizedValue}". A matching hash alone does not establish a skill match.`,

      'return false;'
    )

    return false
  }

  // ========================================
  // INITIAL EXECUTION STATE
  // ========================================

  recordStep(
    'initialization',

    'Initialize Hash Table',

    'Create 101 empty buckets. Each bucket stores a vector of normalized skill strings.',

    'vector<string> table[SIZE];'
  )

  // ========================================
  // INSERT ALL CANDIDATE SKILLS
  // ========================================

  for (const skill of candidateSkills) {
    insert(skill)
  }

  // ========================================
  // SEARCH UNIQUE REQUIRED SKILLS
  // ========================================

  for (const skill of uniqueRequirements) {
    search(skill)
  }

  // ========================================
  // CALCULATE FINAL STATISTICS
  // ========================================

  const matchPercentage =
    totalRequirements === 0

      ? null

      : (
          matchedSkills.length /
          totalRequirements
        ) * 100

  const occupiedBuckets =
    buckets.filter(
      bucket => bucket.length > 0
    ).length

  const longestChain = Math.max(
    0,
    ...buckets.map(
      bucket => bucket.length
    )
  )

  const loadFactor =
    counters.successfulInsertions /
    HASH_TABLE_SIZE

  // ========================================
  // COMPLETE EXECUTION
  // ========================================

  resetOperation('', 'none')

  recordStep(
    'complete',

    'Qualification matching complete',

    matchPercentage === null

      ? 'No valid required skills were provided. The skill matching category is not applicable.'

      : `${matchedSkills.length} of ${totalRequirements} unique required skills matched. Skill match percentage: ${Number(matchPercentage.toFixed(2))}%.`,

    'return (matched / total) * 100.0;'
  )

  // ========================================
  // RETURN FINAL RESULT
  // ========================================

  return {
    steps,

    buckets: buckets.map(
      bucket => [...bucket]
    ),

    matchedSkills: [...matchedSkills],
    missingSkills: [...missingSkills],

    totalRequirements,
    matchPercentage,

    occupiedBuckets,
    longestChain,
    loadFactor,

    counters: { ...counters },
  }
}
