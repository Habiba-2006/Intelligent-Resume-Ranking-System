import { useState } from 'react'

import {
  DEFAULT_MERGE_CANDIDATES,
  generateMergeSortTrace,
} from '../../algorithms/mergeSort'

import type {
  MergeTreeNode,
} from '../../algorithms/mergeSort'

import type {
  DSACandidate,
} from '../../algorithms/types'

import PlaybackControls from './PlaybackControls'
import { usePlayback } from './usePlayback'

import './MergeSortVisualizer.css'

// ==========================================
// TYPES AND CONFIGURATION
// ==========================================

interface CandidateInput {
  id: number
  name: string
  score: string
}

const MAX_CANDIDATES = 15

function defaultInputs(): CandidateInput[] {
  return DEFAULT_MERGE_CANDIDATES.map(
    candidate => ({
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
// RECURSION TREE
// ==========================================

function RecursionTree({
  nodes,
  activeNodeId,
}: {
  nodes: MergeTreeNode[]
  activeNodeId: string | null
}) {
  if (nodes.length === 0) {
    return (
      <div className="merge-empty">
        <strong>Recursion tree not started</strong>

        <p>
          Start execution to observe how
          Merge Sort divides the dataset.
        </p>
      </div>
    )
  }

  const root = nodes.find(
    node => node.parentId === null
  )

  if (!root) {
    return null
  }

  const candidateCount =
    root.right - root.left + 1

  const maxDepth = Math.max(
    ...nodes.map(node => node.depth)
  )

  const width = Math.max(
    420,
    candidateCount * 64
  )

  const height = (maxDepth + 1) * 112 + 24

  function position(node: MergeTreeNode) {
    return {
      x:
        (
          (node.left + node.right + 1) /
          (2 * candidateCount)
        ) * width,

      y: 48 + node.depth * 112,
    }
  }

  return (
    <div className="merge-tree-scroll">

      <svg
        className="merge-tree-svg"
        viewBox={`0 0 ${width} ${height}`}
        style={{ minWidth: `${width}px` }}
        role="img"
        aria-label="Merge Sort recursion tree"
      >

        {/* CONNECTIONS */}

        {nodes.map(node => {
          if (!node.parentId) {
            return null
          }

          const parent = nodes.find(
            item => item.id === node.parentId
          )

          if (!parent) {
            return null
          }

          const from = position(parent)
          const to = position(node)

          return (
            <line
              key={`edge-${node.id}`}
              x1={from.x}
              y1={from.y + 35}
              x2={to.x}
              y2={to.y - 35}
              className="merge-tree-edge"
            />
          )
        })}

        {/* TREE NODES */}

        {nodes.map(node => {
          const point = position(node)

          const active =
            node.id === activeNodeId

          const nodeWidth = Math.max(
            52,
            node.candidates.length * 38 + 12
          )

          return (
            <g
              key={node.id}
              className="merge-tree-node"
              transform={
                `translate(${point.x}, ${point.y})`
              }
            >

              <title>
                Range [{node.left}, {node.right}]
                {' — '}
                {node.status}
                {' — '}
                {node.candidates.map(
                  candidate =>
                    `${candidate.name}: ${candidate.score}%`
                ).join(', ')}
              </title>

              <rect
                x={-nodeWidth / 2}
                y={-35}
                width={nodeWidth}
                height={70}
                rx={9}
                className={[
                  'merge-tree-box',
                  `merge-tree-${node.status}`,
                  active
                    ? 'merge-tree-active'
                    : '',
                ].join(' ')}
              />

              <text
                y={-18}
                textAnchor="middle"
                className="merge-tree-range"
              >
                [{node.left}, {node.right}]
              </text>

              {node.candidates.map(
                (candidate, index) => {
                  const x =
                    -(
                      node.candidates.length *
                      38
                    ) / 2 +
                    index * 38 +
                    19

                  return (
                    <g key={candidate.id}>

                      <rect
                        x={x - 17}
                        y={-8}
                        width={34}
                        height={25}
                        rx={4}
                        className="merge-tree-score-box"
                      />

                      <text
                        x={x}
                        y={8}
                        textAnchor="middle"
                        className="merge-tree-score"
                      >
                        {formatScore(
                          candidate.score
                        )}
                      </text>

                    </g>
                  )
                }
              )}

              <text
                y={29}
                textAnchor="middle"
                className="merge-tree-status"
              >
                {node.status}
              </text>

            </g>
          )
        })}

      </svg>

    </div>
  )
}

// ==========================================
// ARRAY VISUALIZATION
// ==========================================

function CandidateArray({
  candidates,
  activeIndices = [],
  pointer = -1,
  temporary = false,
}: {
  candidates: DSACandidate[]
  activeIndices?: number[]
  pointer?: number
  temporary?: boolean
}) {
  if (candidates.length === 0) {
    return (
      <p className="merge-muted">
        [ Empty array ]
      </p>
    )
  }

  return (
    <div className="merge-array">

      {candidates.map((candidate, index) => {
        const active =
          activeIndices.includes(index) ||
          pointer === index

        const consumed =
          temporary && index < pointer

        return (
          <div
            className="merge-array-item"
            key={`${index}-${candidate.id}`}
          >

            <div
              className={[
                'merge-array-cell',
                active
                  ? 'merge-array-active'
                  : '',
                consumed
                  ? 'merge-array-consumed'
                  : '',
              ].join(' ')}
              title={candidate.name}
            >

              <strong>
                {formatScore(candidate.score)}
              </strong>

              <span>ID {candidate.id}</span>

            </div>

            <span className="merge-array-index">
              [{index}]
            </span>

            {pointer === index && (
              <span className="merge-pointer">
                ▲
              </span>
            )}

          </div>
        )
      })}

    </div>
  )
}

// ==========================================
// MAIN VISUALIZER
// ==========================================

function MergeSortVisualizer() {
  const [candidates, setCandidates] =
    useState<CandidateInput[]>(defaultInputs)

  const [error, setError] = useState('')

  const [dirty, setDirty] = useState(false)

  const [trace, setTrace] = useState(
    () => generateMergeSortTrace(
      DEFAULT_MERGE_CANDIDATES
    )
  )

  const playback = usePlayback(
    trace.steps.length
  )

  const step =
    trace.steps[playback.currentStep]

  // ========================================
  // DATASET MANAGEMENT
  // ========================================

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
    setCandidates(previous =>
      previous.map(candidate =>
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

    const nextId = Math.max(
      0,
      ...candidates.map(
        candidate => candidate.id
      )
    ) + 1

    setCandidates(previous => [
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
    setCandidates(previous =>
      previous.filter(
        candidate => candidate.id !== id
      )
    )

    markChanged()
  }

  // ========================================
  // GENERATE EXECUTION
  // ========================================

  function generateExecution() {
    setError('')
    playback.pause()

    try {
      const parsedCandidates =
        candidates.map(candidate => {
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

      const newTrace =
        generateMergeSortTrace(
          parsedCandidates
        )

      playback.reset()

      setTrace(newTrace)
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

    setTrace(
      generateMergeSortTrace(
        DEFAULT_MERGE_CANDIDATES
      )
    )

    setError('')
    setDirty(false)
  }

  // ========================================
  // OPERATION METRICS
  // ========================================

  const metrics = [
    {
      label: 'Candidates',
      value: step.array.length,
    },
    {
      label: 'Comparisons',
      value: step.counters.comparisons,
    },
    {
      label: 'Array Writes',
      value: step.counters.arrayWrites,
    },
    {
      label: 'Divisions',
      value: step.counters.divisions,
    },
    {
      label: 'Completed Merges',
      value: step.counters.merges,
    },
  ]

  return (
    <div className="merge-visualizer">

      {/* CANDIDATE DATASET */}

      <section className="merge-panel">

        <div className="merge-panel-heading">

          <div>
            <h3>Candidate Dataset</h3>

            <p>
              Customize candidate scores
              to observe how Merge Sort
              creates the complete ranking.
            </p>
          </div>

          <button
            type="button"
            className="merge-secondary-button"
            onClick={restoreDefaults}
          >
            Restore Defaults
          </button>

        </div>

        <div className="merge-input-header">
          <span>ID</span>
          <span>Candidate Name</span>
          <span>Score (%)</span>
          <span />
        </div>

        <div className="merge-candidate-list">

          {candidates.map(candidate => (
            <div
              className="merge-input-row"
              key={candidate.id}
            >

              <span className="merge-candidate-id">
                {candidate.id}
              </span>

              <input
                type="text"
                maxLength={40}
                value={candidate.name}
                aria-label={
                  `Name of candidate ${candidate.id}`
                }
                onChange={event =>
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
                onChange={event =>
                  updateCandidate(
                    candidate.id,
                    'score',
                    event.target.value
                  )
                }
              />

              <button
                type="button"
                className="merge-remove-button"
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
            <p className="merge-muted">
              No candidates. Add candidates
              or simulate an empty array.
            </p>
          )}

        </div>

        <div className="merge-dataset-actions">

          <button
            type="button"
            className="merge-add-button"
            disabled={
              candidates.length >=
              MAX_CANDIDATES
            }
            onClick={addCandidate}
          >
            + Add Candidate
            {' '}({candidates.length}/{MAX_CANDIDATES})
          </button>

          <button
            type="button"
            className="merge-primary-button"
            onClick={generateExecution}
          >
            Generate Execution
          </button>

        </div>

        {error && (
          <div
            className="merge-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {dirty && (
          <div
            className="merge-notice"
            role="status"
          >
            Dataset changed. Generate a new
            execution to apply your changes.
            The visualization still represents
            the previous dataset.
          </div>
        )}

      </section>

      {/* OPERATION COUNTERS */}

      <div className="merge-metrics">

        {metrics.map(metric => (
          <div
            className="merge-metric"
            key={metric.label}
          >
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
          </div>
        ))}

      </div>

      {/* RECURSION TREE */}

      <section className="merge-panel">

        <div className="merge-panel-heading">

          <div>
            <h3>Recursive Division Tree</h3>

            <p>
              Observe how the dataset is
              recursively divided and merged.
            </p>
          </div>

          <span className="merge-phase">
            {step.phase.replace(/-/g, ' ')}
          </span>

        </div>

        <div className="merge-tree-container">

          <RecursionTree
            nodes={step.tree}
            activeNodeId={step.activeNodeId}
          />

        </div>

        <div className="merge-legend">

          <span>
            <i className="merge-legend-dividing" />
            Dividing
          </span>

          <span>
            <i className="merge-legend-merging" />
            Merging
          </span>

          <span>
            <i className="merge-legend-sorted" />
            Sorted
          </span>

          <span>
            <i className="merge-legend-active" />
            Active range
          </span>

        </div>

      </section>

      {/* MAIN ARRAY */}

      <section className="merge-panel">

        <div className="merge-panel-heading">

          <div>
            <h3>Main Candidate Array</h3>

            <p>
              Candidates are written back
              into the original array.
            </p>
          </div>

        </div>

        {step.activeRange && (
          <div className="merge-range-details">

            <span>
              Left: {step.activeRange.left}
            </span>

            <span>
              Middle: {step.middleIndex ?? '—'}
            </span>

            <span>
              Right: {step.activeRange.right}
            </span>

            <span>
              Write index:
              {' '}
              {step.writeIndex >= 0
                ? step.writeIndex
                : '—'}
            </span>

          </div>
        )}

        <div className="merge-main-array">

          <CandidateArray
            candidates={step.array}
            activeIndices={step.activeIndices}
          />

        </div>

        <p className="merge-muted">
          During merging, the main array may
          temporarily contain duplicate entries.
          Original candidates are preserved in
          the temporary arrays until merging
          is complete.
        </p>

      </section>

      {/* TEMPORARY ARRAYS */}

      <section className="merge-panel">

        <div className="merge-panel-heading">

          <div>
            <h3>Temporary Merge Arrays</h3>

            <p>
              Compare the current candidates
              from both sorted subarrays.
            </p>
          </div>

        </div>

        <div className="merge-temporary-grid">

          <div className="merge-temporary-left">

            <div className="merge-temporary-heading">

              <h4>Left Array</h4>

              <span>
                i = {step.leftPointer}
              </span>

            </div>

            <CandidateArray
              candidates={step.leftArray}
              pointer={step.leftPointer}
              temporary
            />

          </div>

          <div className="merge-temporary-right">

            <div className="merge-temporary-heading">

              <h4>Right Array</h4>

              <span>
                j = {step.rightPointer}
              </span>

            </div>

            <CandidateArray
              candidates={step.rightArray}
              pointer={step.rightPointer}
              temporary
            />

          </div>

        </div>

        <p className="merge-muted">
          Highlighted cells indicate the current
          pointers. Faded cells have already
          been copied into the main array.
        </p>

      </section>

      {/* CURRENT OPERATION */}

      <section className="merge-step-panel">

        <span className="merge-step-label">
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

      {/* PLAYBACK */}

      <PlaybackControls
        controller={playback}
      />

      {/* FINAL SORTED RANKING */}

      <section className="merge-panel">

        <div className="merge-panel-heading">

          <div>
            <h3>Complete Sorted Ranking</h3>

            <p>
              Candidates ordered by descending
              score and ascending ID for ties.
            </p>
          </div>

          <span className="merge-result-count">
            {playback.isComplete
              ? step.array.length
              : 0}
            /{step.array.length}
          </span>

        </div>

        {!playback.isComplete ? (
          <div className="merge-empty">
            Complete the execution to view
            the final sorted ranking.
          </div>
        ) : step.array.length === 0 ? (
          <div className="merge-empty">
            No candidates to rank.
          </div>
        ) : (
          <div className="merge-ranking">

            {step.array.map(
              (candidate, index) => (
                <div
                  className="merge-ranking-row"
                  key={candidate.id}
                >

                  <span className="merge-position">
                    #{index + 1}
                  </span>

                  <div className="merge-result-name">

                    <strong>
                      {candidate.name}
                    </strong>

                    <span>
                      Candidate ID {candidate.id}
                    </span>

                  </div>

                  <strong className="merge-result-score">
                    {formatScore(candidate.score)}%
                  </strong>

                </div>
              )
            )}

          </div>
        )}

        {playback.isComplete && (
          <div
            className="merge-complete"
            role="status"
          >
            Execution complete.
            {' '}{step.array.length}
            {' '}candidates sorted successfully.
          </div>
        )}

      </section>

      {/* COMPLEXITY ANALYSIS */}

      <section className="merge-panel">

        <div className="merge-panel-heading">

          <div>
            <h3>Complexity Analysis</h3>

            <p>
              Complexity of the original
              C++ Merge Sort implementation.
            </p>
          </div>

        </div>

        <div className="merge-complexity-grid">

          <div>
            <span>Best-case Time</span>
            <strong>O(n log n)</strong>
          </div>

          <div>
            <span>Average-case Time</span>
            <strong>O(n log n)</strong>
          </div>

          <div>
            <span>Worst-case Time</span>
            <strong>O(n log n)</strong>
          </div>

          <div>
            <span>Auxiliary Array Space</span>
            <strong>O(n)</strong>
          </div>

          <div>
            <span>Recursive Call Stack</span>
            <strong>O(log n)</strong>
          </div>

          <div>
            <span>Single Merge</span>
            <strong>O(m)</strong>
          </div>

        </div>

        <p className="merge-muted">
          Here, n is the total number of
          candidates and m is the number
          of candidates in the current merge.
          These bounds assume fixed-size
          candidate records. The educational
          simulation uses additional memory
          to store execution snapshots.
        </p>

        <div className="merge-notice">

          <strong>Tie-breaking rule:</strong>
          {' '}Candidates with exactly equal
          scores are ordered by ascending ID.
          Displayed positions are not dense
          recruitment ranks.

        </div>

      </section>

    </div>
  )
}

export default MergeSortVisualizer