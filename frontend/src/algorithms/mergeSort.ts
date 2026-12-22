import {
  higherPriority,
  validateCandidates,
} from './types'

import type {
  DSACandidate,
} from './types'

// ==========================================
// TYPES
// ==========================================

export type MergePhase =
  | 'initialization'
  | 'divide'
  | 'base-case'
  | 'prepare-merge'
  | 'compare'
  | 'write'
  | 'merge-complete'
  | 'complete'

export type MergeNodeStatus =
  | 'pending'
  | 'dividing'
  | 'merging'
  | 'sorted'

export interface MergeCounters {
  comparisons: number
  arrayWrites: number
  divisions: number
  merges: number
}

export interface MergeTreeNode {
  id: string
  parentId: string | null
  left: number
  right: number
  depth: number
  candidates: DSACandidate[]
  status: MergeNodeStatus
}

export interface MergeStep {
  array: DSACandidate[]

  leftArray: DSACandidate[]
  rightArray: DSACandidate[]

  leftPointer: number
  rightPointer: number
  writeIndex: number

  activeIndices: number[]

  activeRange: {
    left: number
    right: number
  } | null

  middleIndex: number | null

  tree: MergeTreeNode[]
  activeNodeId: string | null

  phase: MergePhase
  operation: string
  description: string

  counters: MergeCounters

  codeLine: string
}

export interface MergeTrace {
  steps: MergeStep[]
  sortedCandidates: DSACandidate[]
  counters: MergeCounters
  maxDepth: number
}

// ==========================================
// DEFAULT DATASET
// ==========================================

export const DEFAULT_MERGE_CANDIDATES:
  DSACandidate[] = [
    { id: 1, name: 'Ayesha', score: 75 },
    { id: 2, name: 'Ahmed', score: 95 },
    { id: 3, name: 'Sara', score: 60 },
    { id: 4, name: 'Ali', score: 85 },
    { id: 5, name: 'Fatima', score: 90 },
    { id: 6, name: 'Hamza', score: 70 },
    { id: 7, name: 'Zain', score: 85 },
  ]

// ==========================================
// SNAPSHOT HELPERS
// ==========================================

function cloneCandidates(
  candidates: DSACandidate[]
): DSACandidate[] {
  return candidates.map(candidate => ({
    ...candidate,
  }))
}

function cloneTree(
  tree: MergeTreeNode[]
): MergeTreeNode[] {
  return tree.map(node => ({
    ...node,

    candidates: cloneCandidates(
      node.candidates
    ),
  }))
}

// ==========================================
// MERGE SORT EXECUTION TRACE
// ==========================================

export function generateMergeSortTrace(
  candidates: DSACandidate[]
): MergeTrace {
  validateCandidates(candidates)

  const array = cloneCandidates(candidates)

  const steps: MergeStep[] = []

  const tree: MergeTreeNode[] = []

  const counters: MergeCounters = {
    comparisons: 0,
    arrayWrites: 0,
    divisions: 0,
    merges: 0,
  }

  let maxDepth = 0

  let leftArray: DSACandidate[] = []
  let rightArray: DSACandidate[] = []

  let leftPointer = 0
  let rightPointer = 0
  let writeIndex = -1

  let activeRange: {
    left: number
    right: number
  } | null = null

  let middleIndex: number | null = null

  let activeNodeId: string | null = null

  // ========================================
  // RECORD EXECUTION SNAPSHOT
  // ========================================

  function recordStep(
    phase: MergePhase,
    operation: string,
    description: string,
    codeLine = '',
    activeIndices: number[] = []
  ) {
    steps.push({
      array: cloneCandidates(array),

      leftArray: cloneCandidates(leftArray),

      rightArray: cloneCandidates(rightArray),

      leftPointer,
      rightPointer,
      writeIndex,

      activeIndices: [...activeIndices],

      activeRange: activeRange
        ? { ...activeRange }
        : null,

      middleIndex,

      tree: cloneTree(tree),

      activeNodeId,

      phase,
      operation,
      description,

      counters: { ...counters },

      codeLine,
    })
  }

  // ========================================
  // RESET TEMPORARY ARRAYS
  // ========================================

  function clearTemporaryArrays() {
    leftArray = []
    rightArray = []

    leftPointer = 0
    rightPointer = 0
    writeIndex = -1
  }

  // ========================================
  // CREATE RECURSION TREE NODE
  // ========================================

  function createNode(
    left: number,
    right: number,
    depth: number,
    parentId: string | null
  ): MergeTreeNode {
    const node: MergeTreeNode = {
      id: `${left}-${right}`,

      parentId,

      left,
      right,
      depth,

      candidates: cloneCandidates(
        array.slice(left, right + 1)
      ),

      status: 'pending',
    }

    tree.push(node)

    maxDepth = Math.max(maxDepth, depth)

    return node
  }

  // ========================================
  // MERGE TWO SORTED SUBARRAYS
  // ========================================

  function merge(
    left: number,
    middle: number,
    right: number,
    node: MergeTreeNode
  ) {
    activeRange = { left, right }

    middleIndex = middle

    activeNodeId = node.id

    node.status = 'merging'

    leftArray = cloneCandidates(
      array.slice(left, middle + 1)
    )

    rightArray = cloneCandidates(
      array.slice(middle + 1, right + 1)
    )

    leftPointer = 0
    rightPointer = 0
    writeIndex = left

    recordStep(
      'prepare-merge',

      'Prepare temporary arrays',

      `Create sorted left and right arrays
       for the range [${left}, ${right}].`,

      'vector<Candidate> first, second;'
    )

    // ======================================
    // COMPARE AND MERGE
    // ======================================

    while (
      leftPointer < leftArray.length &&
      rightPointer < rightArray.length
    ) {
      const leftCandidate =
        leftArray[leftPointer]

      const rightCandidate =
        rightArray[rightPointer]

      counters.comparisons++

      const chooseLeft = higherPriority(
        leftCandidate,
        rightCandidate
      )

      const selected = chooseLeft
        ? leftCandidate
        : rightCandidate

      const reason =
        leftCandidate.score ===
        rightCandidate.score
          ? 'The scores are equal, so the smaller candidate ID has priority.'
          : 'The candidate with the higher score has priority.'

      recordStep(
        'compare',

        'Compare candidates',

        `Compare ${leftCandidate.name}
         (${leftCandidate.score}%) with
         ${rightCandidate.name}
         (${rightCandidate.score}%).
         ${reason}
         Select ${selected.name}.`,

        'if (comesBefore(first[i], second[j]))',

        [writeIndex]
      )

      const targetIndex = writeIndex

      array[targetIndex] = {
        ...selected,
      }

      counters.arrayWrites++

      if (chooseLeft) {
        leftPointer++
      } else {
        rightPointer++
      }

      writeIndex++

      recordStep(
        'write',

        'Write selected candidate',

        `Place ${selected.name}
         (${selected.score}%) at
         array index ${targetIndex}.`,

        chooseLeft
          ? 'candidates[k++] = first[i++];'
          : 'candidates[k++] = second[j++];',

        [targetIndex]
      )
    }

    // ======================================
    // COPY REMAINING LEFT CANDIDATES
    // ======================================

    while (leftPointer < leftArray.length) {
      const selected = leftArray[leftPointer]

      const targetIndex = writeIndex

      array[targetIndex] = {
        ...selected,
      }

      leftPointer++
      writeIndex++

      counters.arrayWrites++

      recordStep(
        'write',

        'Copy remaining left candidate',

        `The right temporary array is
         exhausted. Copy ${selected.name}
         into array index ${targetIndex}.`,

        'candidates[k++] = first[i++];',

        [targetIndex]
      )
    }

    // ======================================
    // COPY REMAINING RIGHT CANDIDATES
    // ======================================

    while (
      rightPointer < rightArray.length
    ) {
      const selected =
        rightArray[rightPointer]

      const targetIndex = writeIndex

      array[targetIndex] = {
        ...selected,
      }

      rightPointer++
      writeIndex++

      counters.arrayWrites++

      recordStep(
        'write',

        'Copy remaining right candidate',

        `The left temporary array is
         exhausted. Copy ${selected.name}
         into array index ${targetIndex}.`,

        'candidates[k++] = second[j++];',

        [targetIndex]
      )
    }

    // ======================================
    // MERGE COMPLETE
    // ======================================

    counters.merges++

    node.status = 'sorted'

    node.candidates = cloneCandidates(
      array.slice(left, right + 1)
    )

    recordStep(
      'merge-complete',

      'Merge complete',

      `The subarray from index ${left}
       to ${right} is now sorted in
       descending priority order.`,

      'mergeCandidates(candidates, left, mid, right);',

      Array.from(
        { length: right - left + 1 },
        (_, index) => left + index
      )
    )

    clearTemporaryArrays()
  }

  // ========================================
  // RECURSIVE MERGE SORT
  // ========================================

  function mergeSort(
    left: number,
    right: number,
    depth: number,
    parentId: string | null
  ) {
    if (left > right) {
      return
    }

    clearTemporaryArrays()

    const node = createNode(
      left,
      right,
      depth,
      parentId
    )

    activeRange = { left, right }

    activeNodeId = node.id

    middleIndex = null

    // BASE CASE

    if (left === right) {
      node.status = 'sorted'

      recordStep(
        'base-case',

        'Base case reached',

        `The subarray contains only
         ${array[left].name}.
         A single candidate is already sorted.`,

        'if (left >= right) return;',

        [left]
      )

      return
    }

    // DIVIDE

    const middle =
      left + Math.floor((right - left) / 2)

    middleIndex = middle

    node.status = 'dividing'

    counters.divisions++

    recordStep(
      'divide',

      'Divide subarray',

      `Divide indices [${left}, ${right}]
       at middle index ${middle}.
       Left range: [${left}, ${middle}].
       Right range: [${middle + 1}, ${right}].`,

      'int mid = left + (right - left) / 2;',

      [middle]
    )

    // RECURSIVELY SORT LEFT HALF

    mergeSort(
      left,
      middle,
      depth + 1,
      node.id
    )

    // RECURSIVELY SORT RIGHT HALF

    mergeSort(
      middle + 1,
      right,
      depth + 1,
      node.id
    )

    // MERGE BOTH SORTED HALVES

    merge(
      left,
      middle,
      right,
      node
    )
  }

  // ========================================
  // INITIALIZATION
  // ========================================

  recordStep(
    'initialization',

    'Initialize Merge Sort',

    `Load ${array.length} candidates.
     The algorithm will recursively divide
     the dataset and merge sorted subarrays.`,

    'mergeSort(candidates, 0, n - 1);'
  )

  // ========================================
  // START SORTING
  // ========================================

  if (array.length > 0) {
    mergeSort(
      0,
      array.length - 1,
      0,
      null
    )
  }

  // ========================================
  // FINAL EXECUTION STATE
  // ========================================

  clearTemporaryArrays()

  activeRange = null

  middleIndex = null

  activeNodeId = null

  recordStep(
    'complete',

    'Merge Sort complete',

    `All ${array.length} candidates
     have been sorted by descending score.
     Equal scores are ordered by
     ascending candidate ID.`,

    'return;'
  )

  return {
    steps,

    sortedCandidates:
      cloneCandidates(array),

    counters: { ...counters },

    maxDepth,
  }
}