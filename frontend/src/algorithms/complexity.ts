// ==========================================
// COMPLEXITY TYPES
// ==========================================

export type ComplexityAlgorithmId =
  | 'heap'
  | 'merge'
  | 'hash'
  | 'trie'

export type GrowthFunctionId =
  | 'constant'
  | 'logarithmic'
  | 'linear'
  | 'linearithmic'
  | 'quadratic'

export interface ComplexityOperation {
  name: string
  best: string
  average: string
  worst: string
  auxiliarySpace: string
  explanation: string
}

export interface AlgorithmComplexity {
  id: ComplexityAlgorithmId
  name: string
  category: string
  source: string
  color: string
  application: string
  primaryComplexity: string
  storageComplexity: string
  operations: ComplexityOperation[]
  advantages: string[]
  limitations: string[]
  justification: string
}

export interface GrowthFunction {
  id: GrowthFunctionId
  notation: string
  name: string
  color: string
  description: string
}

export interface GrowthPoint {
  inputSize: number
  constant: number
  logarithmic: number
  linear: number
  linearithmic: number
  quadratic: number
}

// ==========================================
// GRAPH CONFIGURATION
// ==========================================

export const MIN_COMPLEXITY_INPUT = 1

export const MAX_COMPLEXITY_INPUT = 1000

export const DEFAULT_COMPLEXITY_INPUT = 100

export const DEFAULT_GRAPH_POINTS = 100

// ==========================================
// ALGORITHM COMPLEXITY DATA
// ==========================================

export const ALGORITHM_COMPLEXITIES:
  AlgorithmComplexity[] = [

  // ========================================
  // MAX HEAP
  // ========================================

  {
    id: 'heap',

    name: 'Max Heap',

    category: 'Priority Queue',

    source: 'MaxHeap.h',

    color: '#4f46e5',

    application: 'Top-K candidate selection',

    primaryComplexity: 'O(k log n) extraction',

    storageComplexity: 'O(n)',

    operations: [
      {
        name: 'Peek maximum',

        best: 'Θ(1)',
        average: 'Θ(1)',
        worst: 'Θ(1)',

        auxiliarySpace: 'O(1)',

        explanation:
          'The highest-priority candidate is stored at the root.',
      },

      {
        name: 'Insert candidate',

        best: 'Θ(1)',
        average: 'Input-dependent',
        worst: 'O(log n)',

        auxiliarySpace: 'O(1)*',

        explanation:
          'Heapify up restores heap order. Vector reallocation may require O(n) additional work.',
      },

      {
        name: 'Extract maximum',

        best: 'Θ(1)',
        average: 'O(log n)',
        worst: 'O(log n)',

        auxiliarySpace: 'O(1)',

        explanation:
          'Remove the root, replace it with the last element and restore heap order using heapify down.',
      },

      {
        name: 'Build using sequential insertion',

        best: 'Θ(n)',
        average: 'Input-dependent',
        worst: 'O(n log n)',

        auxiliarySpace: 'O(1)*',

        explanation:
          'ResumeRank inserts candidates individually rather than using bottom-up heap construction.',
      },

      {
        name: 'Extract Top-K candidates',

        best: 'Θ(k)',
        average: 'O(k log n)',
        worst: 'O(k log n)',

        auxiliarySpace: 'O(k)',

        explanation:
          'Repeated maximum extraction produces the requested shortlist. The result vector stores k candidates.',
      },
    ],

    advantages: [
      'Efficient access to the highest-scoring candidate.',
      'Supports priority-based candidate selection.',
      'Avoids sorting every candidate when only Top-K results are required.',
    ],

    limitations: [
      'The heap does not maintain a fully sorted array.',
      'Top-K extraction modifies the heap.',
      'Sequential construction costs up to O(n log n).',
      'Vector growth can cause occasional reallocation.',
    ],

    justification:
      'Max Heap provides priority-based shortlisting. ResumeRank also compares its Top-K output against the complete Merge Sort ranking to verify ranking consistency.',
  },

  // ========================================
  // MERGE SORT
  // ========================================

  {
    id: 'merge',

    name: 'Merge Sort',

    category: 'Sorting Algorithm',

    source: 'MergeSort.h',

    color: '#0d9488',

    application: 'Complete candidate ranking',

    primaryComplexity: 'Θ(n log n)',

    storageComplexity: 'O(n) auxiliary',

    operations: [
      {
        name: 'Recursive division',

        best: 'Θ(n)',
        average: 'Θ(n)',
        worst: 'Θ(n)',

        auxiliarySpace: 'O(log n)',

        explanation:
          'Recursively divide the candidate array until every subarray contains at most one candidate.',
      },

      {
        name: 'Merge two sorted ranges',

        best: 'Θ(m)',
        average: 'Θ(m)',
        worst: 'Θ(m)',

        auxiliarySpace: 'O(m)',

        explanation:
          'Merge m candidate records from two sorted ranges using temporary arrays.',
      },

      {
        name: 'Complete sorting',

        best: 'Θ(n log n)',
        average: 'Θ(n log n)',
        worst: 'Θ(n log n)',

        auxiliarySpace: 'O(n)',

        explanation:
          'Each recursion level processes all candidate records. There are logarithmically many levels.',
      },
    ],

    advantages: [
      'Predictable asymptotic sorting performance.',
      'Produces a complete ordered candidate ranking.',
      'Supports deterministic score and candidate ID comparisons.',
    ],

    limitations: [
      'Requires temporary storage during merging.',
      'Uses recursive function calls.',
      'Copying complete candidate records may increase actual memory and execution costs.',
    ],

    justification:
      'Merge Sort produces the complete descending score ranking. Candidate IDs provide deterministic tie-breaking when scores are equal.',
  },

  // ========================================
  // HASH TABLE
  // ========================================

  {
    id: 'hash',

    name: 'Hash Table',

    category: 'Hashing',

    source: 'HashTable.h',

    color: '#d97706',

    application: 'Exact qualification matching',

    primaryComplexity: 'Expected O(L(1 + α))',

    storageComplexity: 'O(B + S)',

    operations: [
      {
        name: 'Normalize and hash key',

        best: 'Θ(L)',
        average: 'Θ(L)',
        worst: 'Θ(L)',

        auxiliarySpace: 'O(L)',

        explanation:
          'Normalize the input and calculate its polynomial hash using multiplier 31 and 101 buckets.',
      },

      {
        name: 'Insert qualification',

        best: 'Θ(L)',
        average: 'O(L(1 + α))',
        worst: 'O(L(1 + M))',

        auxiliarySpace: 'O(L)',

        explanation:
          'Calculate the bucket index and inspect its collision chain before inserting a unique normalized qualification.',
      },

      {
        name: 'Exact qualification search',

        best: 'Θ(L)',
        average: 'O(L(1 + α))',
        worst: 'O(L(1 + M))',

        auxiliarySpace: 'O(L)',

        explanation:
          'Calculate the hash and compare the normalized key with entries in the selected bucket.',
      },
    ],

    advantages: [
      'Efficient exact qualification matching with short collision chains.',
      'Prevents duplicate normalized qualifications.',
      'Separate chaining safely handles hash collisions.',
    ],

    limitations: [
      'The implementation uses 101 fixed buckets.',
      'Performance decreases as collision chains grow.',
      'Hashing strings requires processing their characters.',
      'Constant-time lookup is not guaranteed.',
    ],

    justification:
      'Hash Table supports exact matching of candidate qualifications against job requirements. It also prevents duplicate requirements from inflating matching percentages.',
  },

  // ========================================
  // TRIE
  // ========================================

  {
    id: 'trie',

    name: 'Trie',

    category: 'Prefix Tree',

    source: 'Trie.h',

    color: '#7c3aed',

    application: 'Skill dictionary lookup',

    primaryComplexity: 'O(L) exact search',

    storageComplexity: 'O(A × N)',

    operations: [
      {
        name: 'Insert skill',

        best: 'Θ(L)',
        average: 'Θ(L)',
        worst: 'Θ(L)',

        auxiliarySpace: 'O(L)',

        explanation:
          'Normalize the skill and traverse its characters, creating missing nodes. Each new C++ node contains 128 child slots.',
      },

      {
        name: 'Exact search',

        best: 'Θ(L)',
        average: 'Θ(L)',
        worst: 'Θ(L)',

        auxiliarySpace: 'O(L)',

        explanation:
          'Normalization processes the input before character traversal. A successful exact search also requires an end-of-word marker.',
      },

      {
        name: 'Prefix search',

        best: 'Θ(P)',
        average: 'Θ(P)',
        worst: 'Θ(P)',

        auxiliarySpace: 'O(P)',

        explanation:
          'Normalize and traverse the prefix. The final node does not need to represent a complete stored word.',
      },

      {
        name: 'Autocomplete',

        best: 'Θ(P)',
        average: 'Output-dependent',
        worst: 'O(P + A × V + Q + C)',

        auxiliarySpace: 'O(P + D² + C)',

        explanation:
          'Traverse the prefix, recursively visit matching descendants and collect complete words. The C++ implementation scans 128 child slots per visited node and copies prefix strings during recursion.',
      },
    ],

    advantages: [
      'Search cost depends primarily on string length.',
      'Shared prefixes reuse existing nodes.',
      'Supports exact search, prefix search and autocomplete.',
    ],

    limitations: [
      'Each C++ node allocates 128 child pointers.',
      'Non-ASCII characters are removed during normalization.',
      'Autocomplete cost depends on subtree size and output length.',
      'The implementation is not a semantic skill recognition model.',
    ],

    justification:
      'Trie provides exact lookup in the skill dictionary assembled from job requirements and candidate skills. Prefix search and autocomplete are supported by the C++ implementation and demonstrated in the DSA Explorer, but are not currently used in production ranking.',
  },
]

// ==========================================
// THEORETICAL GROWTH FUNCTIONS
// ==========================================

export const GROWTH_FUNCTIONS:
  GrowthFunction[] = [

  {
    id: 'constant',

    notation: 'O(1)',

    name: 'Constant',

    color: '#d97706',

    description:
      'The illustrative operation count remains constant as input size increases.',
  },

  {
    id: 'logarithmic',

    notation: 'O(log n)',

    name: 'Logarithmic',

    color: '#4f46e5',

    description:
      'Growth increases slowly as input size increases.',
  },

  {
    id: 'linear',

    notation: 'O(n)',

    name: 'Linear',

    color: '#0d9488',

    description:
      'Growth is proportional to the input size.',
  },

  {
    id: 'linearithmic',

    notation: 'O(n log n)',

    name: 'Linearithmic',

    color: '#7c3aed',

    description:
      'Common in efficient comparison-based sorting algorithms.',
  },

  {
    id: 'quadratic',

    notation: 'O(n²)',

    name: 'Quadratic',

    color: '#dc2626',

    description:
      'Growth increases proportionally to the square of input size.',
  },
]

// ==========================================
// VARIABLE DEFINITIONS
// ==========================================

export const COMPLEXITY_VARIABLES = [
  {
    symbol: 'n',
    definition: 'Number of candidate records',
  },
  {
    symbol: 'k',
    definition: 'Number of shortlisted candidates',
  },
  {
    symbol: 'm',
    definition: 'Number of records in a merge operation',
  },
  {
    symbol: 'L',
    definition: 'Input key or skill length',
  },
  {
    symbol: 'B',
    definition: 'Number of hash buckets (101)',
  },
  {
    symbol: 'M',
    definition: 'Number of stored hash keys',
  },
  {
    symbol: 'α',
    definition: 'Hash load factor, calculated as M / B',
  },
  {
    symbol: 'S',
    definition: 'Total characters in stored hash keys',
  },
  {
    symbol: 'A',
    definition: 'Trie alphabet size (128 ASCII slots)',
  },
  {
    symbol: 'N',
    definition: 'Total number of Trie nodes',
  },
  {
    symbol: 'P',
    definition: 'Input prefix length',
  },
  {
    symbol: 'V',
    definition: 'Number of visited autocomplete nodes',
  },
  {
    symbol: 'D',
    definition: 'Maximum Trie depth',
  },
  {
    symbol: 'Q',
    definition: 'Total prefix characters copied during recursive autocomplete',
  },
  {
    symbol: 'C',
    definition: 'Total characters in returned suggestions',
  },
]

// ==========================================
// COMPLEXITY NOTES
// ==========================================

export const COMPLEXITY_NOTES = [
  'O describes an asymptotic upper bound. Θ describes an asymptotically tight bound.',

  'The graph compares mathematical growth functions rather than measured execution times.',

  'Candidate record comparisons and copies are treated as constant-cost operations unless otherwise stated.',

  'Heap insertion bounds describe heap adjustment with amortized vector growth. A single reallocation can cost O(n).',

  'Heap Top-K extraction excludes initial heap construction.',

  'Hash average-case bounds assume reasonably distributed keys and use the expected collision-chain length.',

  'Hash string comparison costs assume compared keys have lengths bounded by O(L).',

  'Trie storage uses the actual C++ allocation of 128 child pointers per node.',

  'Trie insertion auxiliary space excludes newly allocated permanent tree nodes.',

  'The recursive autocomplete space bound includes copied prefix strings and returned suggestions.',

  'Production algorithm complexity excludes educational visualization snapshots, database operations, document extraction and AI processing.',
]

// ==========================================
// INPUT VALIDATION
// ==========================================

export function validateComplexityInput(
  inputSize: number
): void {

  if (!Number.isSafeInteger(inputSize)) {
    throw new Error(
      'Input size must be a safe integer.'
    )
  }

  if (
    inputSize < MIN_COMPLEXITY_INPUT ||
    inputSize > MAX_COMPLEXITY_INPUT
  ) {
    throw new Error(
      `Input size must be between ${
        MIN_COMPLEXITY_INPUT
      } and ${
        MAX_COMPLEXITY_INPUT
      }.`
    )
  }
}

// ==========================================
// GROWTH CALCULATION
// ==========================================

export function calculateGrowth(
  id: GrowthFunctionId,
  inputSize: number
): number {

  validateComplexityInput(inputSize)

  switch (id) {

    case 'constant':
      return 1

    case 'logarithmic':
      return Math.log2(inputSize)

    case 'linear':
      return inputSize

    case 'linearithmic':
      return (
        inputSize *
        Math.log2(inputSize)
      )

    case 'quadratic':
      return inputSize * inputSize

    default:
      throw new Error(
        'Unknown growth function.'
      )
  }
}

// ==========================================
// SINGLE GRAPH POINT
// ==========================================

export function createGrowthPoint(
  inputSize: number
): GrowthPoint {

  validateComplexityInput(inputSize)

  return {
    inputSize,

    constant:
      calculateGrowth(
        'constant',
        inputSize
      ),

    logarithmic:
      calculateGrowth(
        'logarithmic',
        inputSize
      ),

    linear:
      calculateGrowth(
        'linear',
        inputSize
      ),

    linearithmic:
      calculateGrowth(
        'linearithmic',
        inputSize
      ),

    quadratic:
      calculateGrowth(
        'quadratic',
        inputSize
      ),
  }
}

// ==========================================
// GENERATE GRAPH DATA
// ==========================================

export function generateGrowthSeries(
  maximumInput: number,
  requestedPoints: number =
    DEFAULT_GRAPH_POINTS
): GrowthPoint[] {

  validateComplexityInput(maximumInput)

  if (
    !Number.isSafeInteger(requestedPoints) ||
    requestedPoints < 2 ||
    requestedPoints > 1000
  ) {
    throw new Error(
      'Graph point count must be between 2 and 1000.'
    )
  }

  if (maximumInput === 1) {
    return [createGrowthPoint(1)]
  }

  const pointCount = Math.min(
    maximumInput,
    requestedPoints
  )

  const sizes = new Set<number>()

  for (
    let index = 0;
    index < pointCount;
    index++
  ) {

    const inputSize = Math.round(
      1 +
      (
        index *
        (maximumInput - 1)
      ) /
      (pointCount - 1)
    )

    sizes.add(inputSize)
  }

  return Array.from(sizes)
    .sort((a, b) => a - b)
    .map(createGrowthPoint)
}

// ==========================================
// HASH LOAD FACTOR
// ==========================================

export function calculateHashLoadFactor(
  storedKeys: number,
  bucketCount: number = 101
): number {

  if (
    !Number.isSafeInteger(storedKeys) ||
    storedKeys < 0
  ) {
    throw new Error(
      'Stored key count must be a non-negative integer.'
    )
  }

  if (
    !Number.isSafeInteger(bucketCount) ||
    bucketCount <= 0
  ) {
    throw new Error(
      'Bucket count must be a positive integer.'
    )
  }

  return storedKeys / bucketCount
}

// ==========================================
// FORMAT THEORETICAL GROWTH
// ==========================================

export function formatGrowthValue(
  value: number
): string {

  if (
    !Number.isFinite(value) ||
    value < 0
  ) {
    throw new Error(
      'Growth value must be finite and non-negative.'
    )
  }

  return new Intl.NumberFormat(
    'en-US',
    {
      maximumFractionDigits: 2,
    }
  ).format(value)
}