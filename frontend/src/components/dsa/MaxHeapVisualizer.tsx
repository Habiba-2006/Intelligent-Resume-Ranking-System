import { useState } from 'react'

import {
  DEFAULT_HEAP_CANDIDATES,
  generateHeapTrace,
} from '../../algorithms/maxHeap'

import type {
  DSACandidate,
} from '../../algorithms/types'

import PlaybackControls from './PlaybackControls'
import { usePlayback } from './usePlayback'

import './MaxHeapVisualizer.css'

interface CandidateInput {
  id: number
  name: string
  score: string
}

const MAX_CANDIDATES = 15

function defaultInputs(): CandidateInput[] {
  return DEFAULT_HEAP_CANDIDATES.map(
    (candidate) => ({
      id: candidate.id,
      name: candidate.name,
      score: String(candidate.score),
    })
  )
}

function formatScore(score: number): string {
  return String(Number(score.toFixed(2)))
}

// ==========================================
// BINARY TREE VISUALIZATION
// ==========================================

function HeapTree({
  heap,
  activeIndices,
}: {
  heap: DSACandidate[]
  activeIndices: number[]
}) {
  if (heap.length === 0) {
    return (
      <div className="heap-empty-tree">
        <strong>Empty Max Heap</strong>

        <p>
          Candidates will appear here as
          they are inserted.
        </p>
      </div>
    )
  }

  const depth = Math.floor(
    Math.log2(heap.length)
  ) + 1

  const width = Math.max(
    360,
    Math.pow(2, depth - 1) * 94
  )

  const height = depth * 112 + 20

  const positions = heap.map(
    (_, index) => {
      const level = Math.floor(
        Math.log2(index + 1)
      )

      const firstIndex =
        Math.pow(2, level) - 1

      const position = index - firstIndex

      const nodesAtLevel =
        Math.pow(2, level)

      return {
        x:
          ((position + 0.5) /
            nodesAtLevel) * width,

        y: 45 + level * 112,
      }
    }
  )

  return (
    <div className="heap-tree-scroll">

      <svg
        className="heap-tree-svg"
        viewBox={`0 0 ${width} ${height}`}
        style={{
          minWidth: `${width}px`,
        }}
        role="img"
        aria-label={
          'Binary tree representation of the Max Heap'
        }
      >

        {/* TREE CONNECTIONS */}

        {heap.map((candidate, index) => {
          if (index === 0) {
            return null
          }

          const parent = Math.floor(
            (index - 1) / 2
          )

          const from = positions[parent]
          const to = positions[index]

          const active =
            activeIndices.includes(parent) &&
            activeIndices.includes(index)

          return (
            <line
              key={`edge-${candidate.id}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              className={
                active
                  ? 'heap-edge heap-edge-active'
                  : 'heap-edge'
              }
            />
          )
        })}

        {/* TREE NODES */}

        {heap.map((candidate, index) => {
          const position = positions[index]

          const active =
            activeIndices.includes(index)

          const shortName =
            candidate.name.length > 12
              ? candidate.name.slice(0, 11) + '…'
              : candidate.name

          return (
            <g
              key={candidate.id}
              transform={
                `translate(${position.x}, ${position.y})`
              }
              className="heap-tree-node"
            >

              <title>
                {candidate.name},
                {' '}ID {candidate.id},
                {' '}score {candidate.score}%
              </title>

              <circle
                r="31"
                className={
                  active
                    ? 'heap-node heap-node-active'
                    : 'heap-node'
                }
              />

              <text
                y="-3"
                textAnchor="middle"
                className="heap-node-score"
              >
                {formatScore(candidate.score)}
              </text>

              <text
                y="14"
                textAnchor="middle"
                className="heap-node-id"
              >
                ID {candidate.id}
              </text>

              <text
                y="49"
                textAnchor="middle"
                className="heap-node-name"
              >
                {shortName}
              </text>

              <text
                y="64"
                textAnchor="middle"
                className="heap-node-index"
              >
                Index {index}
              </text>

            </g>
          )
        })}

      </svg>

    </div>
  )
}

// ==========================================
// MAIN VISUALIZER
// ==========================================

function MaxHeapVisualizer() {
  const [candidates, setCandidates] =
    useState<CandidateInput[]>(defaultInputs)

  const [topK, setTopK] = useState('3')

  const [error, setError] = useState('')

  const [dirty, setDirty] = useState(false)

  const [execution, setExecution] =
    useState(() => ({
      trace: generateHeapTrace(
        DEFAULT_HEAP_CANDIDATES,
        3
      ),
      requestedK: 3,
      candidateCount:
        DEFAULT_HEAP_CANDIDATES.length,
    }))

  const trace = execution.trace

  const playback = usePlayback(
    trace.steps.length
  )

  const step =
    trace.steps[playback.currentStep]

  const effectiveK = Math.min(
    execution.requestedK,
    execution.candidateCount
  )

  function markChanged() {
    setDirty(true)
    setError('')
    playback.pause()
  }

  function updateCandidate(
    id: number,
    field: 'name' | 'score',
    value: string
  ) {
    setCandidates((previous) =>
      previous.map((candidate) =>
        candidate.id === id
          ? {
              ...candidate,
              [field]: value,
            }
          : candidate
      )
    )

    markChanged()
  }

  function addCandidate() {
    if (
      candidates.length >= MAX_CANDIDATES
    ) {
      return
    }

    const nextId =
      Math.max(
        0,
        ...candidates.map(
          (candidate) => candidate.id
        )
      ) + 1

    setCandidates((previous) => [
      ...previous,
      {
        id: nextId,
        name: `Candidate ${nextId}`,
        score: '50',
      },
    ])

    markChanged()
  }

  function removeCandidate(id: number) {
    setCandidates((previous) =>
      previous.filter(
        (candidate) => candidate.id !== id
      )
    )

    markChanged()
  }

  function generateExecution() {
    setError('')
    playback.pause()

    try {
      if (!topK.trim()) {
        throw new Error(
          'Enter a value for Top K.'
        )
      }

      const requestedK = Number(topK)

      if (
        !Number.isSafeInteger(requestedK) ||
        requestedK < 0
      ) {
        throw new Error(
          'Top K must be a non-negative integer.'
        )
      }

      const parsedCandidates =
        candidates.map((candidate) => {
          if (!candidate.score.trim()) {
            throw new Error(
              `Enter a score for candidate ID ${candidate.id}.`
            )
          }

          return {
            id: candidate.id,
            name: candidate.name.trim(),
            score: Number(candidate.score),
          }
        })

      const newTrace = generateHeapTrace(
        parsedCandidates,
        requestedK
      )

      playback.reset()

      setExecution({
        trace: newTrace,
        requestedK,
        candidateCount:
          parsedCandidates.length,
      })

      setDirty(false)

    } catch (exception) {
      setError(
        exception instanceof Error
          ? exception.message
          : 'Unable to generate execution.'
      )
    }
  }

  function restoreDefaults() {
    playback.reset()

    setCandidates(defaultInputs())
    setTopK('3')
    setError('')
    setDirty(false)

    setExecution({
      trace: generateHeapTrace(
        DEFAULT_HEAP_CANDIDATES,
        3
      ),
      requestedK: 3,
      candidateCount:
        DEFAULT_HEAP_CANDIDATES.length,
    })
  }

  const metrics = [
    {
      label: 'Heap Size',
      value: step.heap.length,
    },
    {
      label: 'Comparisons',
      value: step.counters.comparisons,
    },
    {
      label: 'Swaps',
      value: step.counters.swaps,
    },
    {
      label: 'Insertions',
      value: step.counters.insertions,
    },
    {
      label: 'Extractions',
      value: step.counters.extractions,
    },
  ]

  return (
    <div className="heap-visualizer">

      {/* CANDIDATE INPUT */}

      <section className="heap-panel">

        <div className="heap-panel-heading">

          <div>
            <h3>Candidate Dataset</h3>

            <p>
              Edit the candidate scores and
              select how many candidates
              should be shortlisted.
            </p>
          </div>

          <button
            type="button"
            className="heap-secondary-button"
            onClick={restoreDefaults}
          >
            Restore Defaults
          </button>

        </div>

        <div className="heap-input-header">
          <span>ID</span>
          <span>Candidate Name</span>
          <span>Score (%)</span>
          <span />
        </div>

        <div className="heap-candidate-list">

          {candidates.map((candidate) => (
            <div
              className="heap-input-row"
              key={candidate.id}
            >

              <span className="heap-candidate-id">
                {candidate.id}
              </span>

              <input
                type="text"
                maxLength={40}
                value={candidate.name}
                aria-label={
                  `Name of candidate ${candidate.id}`
                }
                onChange={(event) =>
                  updateCandidate(
                    candidate.id,
                    'name',
                    event.target.value
                  )
                }
              />

              <input
                type="number"
                min={0}
                max={100}
                step="any"
                value={candidate.score}
                aria-label={
                  `Score of candidate ${candidate.id}`
                }
                onChange={(event) =>
                  updateCandidate(
                    candidate.id,
                    'score',
                    event.target.value
                  )
                }
              />

              <button
                type="button"
                className="heap-remove-button"
                aria-label={
                  `Remove candidate ${candidate.id}`
                }
                onClick={() =>
                  removeCandidate(candidate.id)
                }
              >
                ×
              </button>

            </div>
          ))}

          {candidates.length === 0 && (
            <p className="heap-muted">
              No candidates. Add candidates
              or simulate an empty heap.
            </p>
          )}

        </div>

        <button
          type="button"
          className="heap-add-button"
          disabled={
            candidates.length >= MAX_CANDIDATES
          }
          onClick={addCandidate}
        >
          + Add Candidate
          {' '}({candidates.length}/{MAX_CANDIDATES})
        </button>

        <div className="heap-generate-row">

          <label className="heap-topk-label">
            Top K

            <input
              type="number"
              min={0}
              step={1}
              value={topK}
              onChange={(event) => {
                setTopK(event.target.value)
                markChanged()
              }}
            />
          </label>

          <button
            type="button"
            className="heap-primary-button"
            onClick={generateExecution}
          >
            Generate Execution
          </button>

        </div>

        {error && (
          <div
            className="heap-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {dirty && (
          <div
            className="heap-notice"
            role="status"
          >
            Dataset changed. Generate a new
            execution to apply your changes.
            The visualization below still
            represents the previous dataset.
          </div>
        )}

      </section>

      {/* OPERATION COUNTERS */}

      <div className="heap-metrics">

        {metrics.map((metric) => (
          <div
            className="heap-metric"
            key={metric.label}
          >
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
          </div>
        ))}

      </div>

      {/* TREE VISUALIZATION */}

      <section className="heap-panel">

        <div className="heap-panel-heading">

          <div>
            <h3>Binary Heap Tree</h3>

            <p>
              Higher-priority candidates
              move toward the root.
            </p>
          </div>

          <span className="heap-phase">
            {step.phase.replace(/-/g, ' ')}
          </span>

        </div>

        <div className="heap-tree-container">

          <HeapTree
            heap={step.heap}
            activeIndices={step.activeIndices}
          />

        </div>

        <div className="heap-legend">

          <span>
            <i className="heap-legend-normal" />
            Candidate node
          </span>

          <span>
            <i className="heap-legend-active" />
            Active operation
          </span>

        </div>

      </section>

      {/* ARRAY REPRESENTATION */}

      <section className="heap-panel">

        <div className="heap-panel-heading">

          <div>
            <h3>Underlying Array</h3>

            <p>
              The heap is stored as a
              contiguous candidate vector.
            </p>
          </div>

        </div>

        <div className="heap-array">

          {step.heap.map((candidate, index) => (
            <div
              className="heap-array-item"
              key={candidate.id}
            >

              <div
                className={
                  step.activeIndices.includes(index)
                    ? 'heap-array-cell heap-array-active'
                    : 'heap-array-cell'
                }
                title={candidate.name}
              >
                <strong>
                  {formatScore(candidate.score)}
                </strong>

                <span>ID {candidate.id}</span>
              </div>

              <span className="heap-array-index">
                [{index}]
              </span>

            </div>
          ))}

          {step.heap.length === 0 && (
            <p className="heap-muted">
              [ Empty array ]
            </p>
          )}

        </div>

        <div className="heap-index-formulas">
          <code>Parent = (i - 1) / 2</code>
          <code>Left = 2i + 1</code>
          <code>Right = 2i + 2</code>
        </div>

        <p className="heap-muted">
          Parent calculation uses integer
          division for indices greater than zero.
        </p>

      </section>

      {/* EXECUTION EXPLANATION */}

      <section className="heap-step-panel">

        <span className="heap-step-label">
          CURRENT OPERATION
        </span>

        <h3>{step.operation}</h3>

        <p>{step.description}</p>

        {step.codeLine && (
          <pre>
            <code>{step.codeLine}</code>
          </pre>
        )}

      </section>

      {/* PLAYBACK CONTROLS */}

      <PlaybackControls
        controller={playback}
      />

      {/* SHORTLIST */}

      <section className="heap-panel">

        <div className="heap-panel-heading">

          <div>
            <h3>Top-K Shortlist</h3>

            <p>
              Candidates extracted in
              priority order.
            </p>
          </div>

          <span className="heap-result-count">
            {step.extracted.length}/{effectiveK}
          </span>

        </div>

        {execution.requestedK >
          execution.candidateCount && (
          <p className="heap-notice">
            Requested Top K is larger than
            the dataset. All available
            candidates will be selected.
          </p>
        )}

        {step.extracted.length === 0 ? (
          <div className="heap-empty-result">
            No candidates extracted yet.
          </div>
        ) : (
          <div className="heap-shortlist">

            {step.extracted.map(
              (candidate, index) => (
                <div
                  className="heap-shortlist-row"
                  key={candidate.id}
                >

                  <span className="heap-position">
                    #{index + 1}
                  </span>

                  <div className="heap-result-name">
                    <strong>
                      {candidate.name}
                    </strong>

                    <span>
                      Candidate ID {candidate.id}
                    </span>
                  </div>

                  <strong className="heap-result-score">
                    {formatScore(candidate.score)}%
                  </strong>

                </div>
              )
            )}

          </div>
        )}

        {playback.isComplete && (
          <div
            className="heap-complete"
            role="status"
          >
            Execution complete.
            {' '}{step.extracted.length}
            {' '}candidates selected and
            {' '}{step.heap.length}
            {' '}remaining in the heap.
          </div>
        )}

      </section>

      {/* COMPLEXITY */}

      <section className="heap-panel">

        <div className="heap-panel-heading">
          <div>
            <h3>Complexity Analysis</h3>

            <p>
              Complexity of the original
              C++ Max Heap implementation.
            </p>
          </div>
        </div>

        <div className="heap-complexity-grid">

          <div>
            <span>Single Insertion</span>
            <strong>O(log n)</strong>
          </div>

          <div>
            <span>Read Maximum</span>
            <strong>O(1)</strong>
          </div>

          <div>
            <span>Extract Maximum</span>
            <strong>O(log n)</strong>
          </div>

          <div>
            <span>Sequential Construction</span>
            <strong>O(n log n)</strong>
          </div>

          <div>
            <span>Top-K Extraction</span>
            <strong>O(k log n)</strong>
          </div>

          <div>
            <span>Heap Storage</span>
            <strong>O(n)</strong>
          </div>

        </div>

        <p className="heap-muted">
          These are worst-case time bounds
          and heap storage complexity.
          Candidate records are treated as
          fixed-size items for this analysis.
          The educational simulation uses
          additional memory to store snapshots.
        </p>

        <div className="heap-notice">
          <strong>Tie-breaking rule:</strong>
          {' '}When two candidates have exactly
          equal scores, the smaller candidate
          ID receives higher priority.
          Shortlist positions are not dense
          recruitment ranks.
        </div>

      </section>

    </div>
  )
}

export default MaxHeapVisualizer