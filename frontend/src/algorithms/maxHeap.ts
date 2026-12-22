import {
  higherPriority,
  validateCandidates,
} from './types'

import type {
  DSACandidate,
  OperationCounters,
} from './types'

export type HeapPhase =
  | 'initialization'
  | 'insertion'
  | 'heapify-up'
  | 'heap-built'
  | 'extraction'
  | 'heapify-down'
  | 'complete'

export interface HeapStep {
  heap: DSACandidate[]
  extracted: DSACandidate[]
  activeIndices: number[]
  phase: HeapPhase
  operation: string
  description: string
  counters: OperationCounters
  codeLine: string
}

export interface HeapTrace {
  steps: HeapStep[]
  topCandidates: DSACandidate[]
  remainingHeap: DSACandidate[]
  counters: OperationCounters
}

export const DEFAULT_HEAP_CANDIDATES:
  DSACandidate[] = [
    { id: 1, name: 'Ayesha', score: 75 },
    { id: 2, name: 'Ahmed', score: 95 },
    { id: 3, name: 'Sara', score: 60 },
    { id: 4, name: 'Ali', score: 85 },
    { id: 5, name: 'Fatima', score: 90 },
    { id: 6, name: 'Hamza', score: 70 },
    { id: 7, name: 'Zain', score: 85 },
  ]

export function generateHeapTrace(
  candidates: DSACandidate[],
  topK: number
): HeapTrace {
  validateCandidates(candidates)

  if (
    !Number.isSafeInteger(topK) ||
    topK < 0
  ) {
    throw new Error(
      'Top K must be a non-negative integer.'
    )
  }

  const heap: DSACandidate[] = []
  const extracted: DSACandidate[] = []
  const steps: HeapStep[] = []

  const counters: OperationCounters = {
    comparisons: 0,
    swaps: 0,
    insertions: 0,
    extractions: 0,
  }

  function record(
    phase: HeapPhase,
    operation: string,
    description: string,
    activeIndices: number[] = [],
    codeLine = ''
  ) {
    steps.push({
      heap: heap.map(
        (candidate) => ({ ...candidate })
      ),

      extracted: extracted.map(
        (candidate) => ({ ...candidate })
      ),

      activeIndices: [...activeIndices],

      phase,
      operation,
      description,
      counters: { ...counters },
      codeLine,
    })
  }

  function describeCandidate(
    candidate: DSACandidate
  ): string {
    return (
      `${candidate.name} ` +
      `(${candidate.score}%, ID ${candidate.id})`
    )
  }

  function compare(
    firstIndex: number,
    secondIndex: number,
    phase: HeapPhase
  ): boolean {
    const first = heap[firstIndex]
    const second = heap[secondIndex]

    counters.comparisons++

    const result = higherPriority(
      first,
      second
    )

    const reason =
      first.score === second.score
        ? 'Scores are equal. Smaller ID wins.'
        : 'Higher score receives priority.'

    record(
      phase,
      'Compare candidates',
      `${describeCandidate(first)} versus ` +
        `${describeCandidate(second)}. ` +
        `${reason} ` +
        `${result ? first.name : second.name} ` +
        'has higher priority.',
      [firstIndex, secondIndex],
      'higherPriority(a, b)'
    )

    return result
  }

  function swap(
    firstIndex: number,
    secondIndex: number,
    phase: HeapPhase
  ) {
    const first = heap[firstIndex]
    const second = heap[secondIndex]

    const temporary = heap[firstIndex]

    heap[firstIndex] = heap[secondIndex]
    heap[secondIndex] = temporary

    counters.swaps++

    record(
      phase,
      'Swap candidates',
      `Swap ${first.name} and ${second.name} ` +
        'to restore the Max Heap property.',
      [firstIndex, secondIndex],
      'swap(heap[index], heap[target]);'
    )
  }

  // =====================================
  // INITIALIZATION
  // =====================================

  record(
    'initialization',
    'Initialize Max Heap',
    'Create an empty vector to store candidates.',
    [],
    'vector<Candidate> heap;'
  )

  // =====================================
  // HEAPIFY UP
  // =====================================

  function heapifyUp(startIndex: number) {
    let index = startIndex

    while (index > 0) {
      const parent = Math.floor(
        (index - 1) / 2
      )

      const shouldSwap = compare(
        index,
        parent,
        'heapify-up'
      )

      if (!shouldSwap) {
        record(
          'heapify-up',
          'Heap property satisfied',
          'The parent already has higher priority. ' +
            'Stop heapifying upward.',
          [index, parent],
          'break;'
        )

        break
      }

      swap(index, parent, 'heapify-up')

      index = parent
    }
  }

  // =====================================
  // INSERT CANDIDATES
  // =====================================

  for (const candidate of candidates) {
    heap.push({ ...candidate })

    counters.insertions++

    record(
      'insertion',
      'Insert candidate',
      `Append ${describeCandidate(candidate)} ` +
        'to the end of the heap.',
      [heap.length - 1],
      'heap.push_back(candidate);'
    )

    heapifyUp(heap.length - 1)

    record(
      'insertion',
      'Insertion complete',
      `${candidate.name} has been inserted. ` +
        'The Max Heap property is restored.',
      [],
      'heapifyUp(heap.size() - 1);'
    )
  }

  record(
    'heap-built',
    'Heap construction complete',
    `All ${heap.length} candidates have been ` +
      'inserted using sequential insertion.',
    heap.length > 0 ? [0] : [],
    'rankingHeap.insert(candidate);'
  )

  // =====================================
  // HEAPIFY DOWN
  // =====================================

  function heapifyDown(startIndex: number) {
    let index = startIndex

    while (true) {
      const left = 2 * index + 1
      const right = 2 * index + 2

      let largest = index

      if (
        left < heap.length &&
        compare(
          left,
          largest,
          'heapify-down'
        )
      ) {
        largest = left
      }

      if (
        right < heap.length &&
        compare(
          right,
          largest,
          'heapify-down'
        )
      ) {
        largest = right
      }

      if (largest === index) {
        record(
          'heapify-down',
          'Heap property satisfied',
          'No child has higher priority than ' +
            'the current candidate.',
          [index],
          'if (largest == index) break;'
        )

        break
      }

      swap(
        index,
        largest,
        'heapify-down'
      )

      index = largest
    }
  }

  // =====================================
  // TOP-K EXTRACTION
  // =====================================

  let remainingK = topK

  while (
    remainingK > 0 &&
    heap.length > 0
  ) {
    const top = heap[0]

    record(
      'extraction',
      'Identify maximum',
      `${describeCandidate(top)} is at the root ` +
        'and has the highest priority.',
      [0],
      'Candidate top = heap[0];'
    )

    heap[0] = heap[heap.length - 1]
    heap.pop()

    extracted.push({ ...top })

    counters.extractions++

    record(
      'extraction',
      'Extract maximum',
      `${top.name} joins the Top-K shortlist. ` +
        (
          heap.length > 0
            ? 'Move the last candidate to the root.'
            : 'The heap is now empty.'
        ),
      heap.length > 0 ? [0] : [],
      'heap[0] = heap.back(); heap.pop_back();'
    )

    if (heap.length > 0) {
      heapifyDown(0)
    }

    remainingK--

    record(
      'extraction',
      'Extraction complete',
      `${extracted.length} of ` +
        `${Math.min(topK, candidates.length)} ` +
        'requested available candidates selected.',
      [],
      'result.push_back(extractMax());'
    )
  }

  // =====================================
  // FINAL RESULT
  // =====================================

  record(
    'complete',
    'Top-K selection complete',
    `Selected ${extracted.length} candidates. ` +
      `${heap.length} candidates remain in the heap.`,
    [],
    'return result;'
  )

  return {
    steps,

    topCandidates: extracted.map(
      (candidate) => ({ ...candidate })
    ),

    remainingHeap: heap.map(
      (candidate) => ({ ...candidate })
    ),

    counters: { ...counters },
  }
}