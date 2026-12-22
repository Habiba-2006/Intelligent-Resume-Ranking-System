export interface DSACandidate {
  id: number
  name: string
  score: number
}

export interface OperationCounters {
  comparisons: number
  swaps: number
  insertions: number
  extractions: number
}

export function higherPriority(
  a: DSACandidate,
  b: DSACandidate
): boolean {
  if (a.score !== b.score) {
    return a.score > b.score
  }

  return a.id < b.id
}

export function validateCandidates(
  candidates: DSACandidate[]
): void {
  const ids = new Set<number>()

  for (const candidate of candidates) {
    if (
      !Number.isSafeInteger(candidate.id) ||
      candidate.id <= 0
    ) {
      throw new Error(
        'Candidate IDs must be positive integers.'
      )
    }

    if (ids.has(candidate.id)) {
      throw new Error(
        'Candidate IDs must be unique.'
      )
    }

    if (!candidate.name.trim()) {
      throw new Error(
        'Candidate names cannot be empty.'
      )
    }

    if (
      !Number.isFinite(candidate.score) ||
      candidate.score < 0 ||
      candidate.score > 100
    ) {
      throw new Error(
        'Candidate scores must be between 0 and 100.'
      )
    }

    ids.add(candidate.id)
  }
}