import './ComplexityComparison.css'

import { useState } from 'react'

import ComplexityGraph from './ComplexityGraph'

import {
  ALGORITHM_COMPLEXITIES,
  COMPLEXITY_VARIABLES,
  COMPLEXITY_NOTES,
} from '../../algorithms/complexity'

import type {
  ComplexityAlgorithmId,
  AlgorithmComplexity,
} from '../../algorithms/complexity'

// ==========================================
// ALGORITHM ICONS
// ==========================================

function ComplexityIcon({
  algorithm,
}: {
  algorithm: ComplexityAlgorithmId
}) {

  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >

      {algorithm === 'heap' && (
        <>
          <path d="M16 7L7 19M16 7L25 19" />
          <circle cx="16" cy="6" r="4" />
          <circle cx="7" cy="22" r="4" />
          <circle cx="25" cy="22" r="4" />
        </>
      )}

      {algorithm === 'merge' && (
        <>
          <path d="M7 5V27M3 9L7 5L11 9" />
          <path d="M17 7H28" />
          <path d="M17 13H25" />
          <path d="M17 19H22" />
          <path d="M17 25H19" />
        </>
      )}

      {algorithm === 'hash' && (
        <>
          <path d="M12 4L8 28" />
          <path d="M24 4L20 28" />
          <path d="M5 12H28" />
          <path d="M3 21H26" />
        </>
      )}

      {algorithm === 'trie' && (
        <>
          <circle cx="16" cy="5" r="3" />
          <circle cx="7" cy="16" r="3" />
          <circle cx="25" cy="16" r="3" />
          <circle cx="7" cy="27" r="3" />
          <circle cx="25" cy="27" r="3" />
          <path d="M14 8L9 13" />
          <path d="M18 8L23 13" />
          <path d="M7 19V24" />
          <path d="M25 19V24" />
        </>
      )}

    </svg>
  )
}

// ==========================================
// ALGORITHM SUMMARY CARD
// ==========================================

function AlgorithmSummaryCard({
  algorithm,
  selected,
  onSelect,
}: {
  algorithm: AlgorithmComplexity
  selected: boolean
  onSelect: () => void
}) {

  return (
    <button
      type="button"
      className={[
        'complexity-summary-card',
        `complexity-theme-${algorithm.id}`,
        selected
          ? 'complexity-summary-selected'
          : '',
      ].join(' ')}
      aria-pressed={selected}
      onClick={onSelect}
    >

      <div className="complexity-summary-top">

        <div className="complexity-algorithm-icon">
          <ComplexityIcon
            algorithm={algorithm.id}
          />
        </div>

        {selected && (
          <span className="complexity-selected-label">
            Selected
          </span>
        )}

      </div>

      <span className="complexity-summary-category">
        {algorithm.category}
      </span>

      <h3>{algorithm.name}</h3>

      <p>{algorithm.application}</p>

      <div className="complexity-summary-metrics">

        <div>
          <span>Key Time Complexity</span>

          <strong>
            {algorithm.primaryComplexity}
          </strong>
        </div>

        <div>
          <span>Storage / Space</span>

          <strong>
            {algorithm.storageComplexity}
          </strong>
        </div>

      </div>

      <div className="complexity-summary-footer">

        <span>{algorithm.source}</span>

        <span aria-hidden="true">→</span>

      </div>

    </button>
  )
}

// ==========================================
// DETAILED COMPLEXITY TABLE
// ==========================================

function ComplexityDetails({
  algorithm,
}: {
  algorithm: AlgorithmComplexity
}) {

  return (
    <section
      className={[
        'complexity-details',
        `complexity-theme-${algorithm.id}`,
      ].join(' ')}
      aria-label={
        `${algorithm.name} complexity details`
      }
    >

      {/* DETAILS HEADER */}

      <div className="complexity-details-header">

        <div className="complexity-details-title">

          <div className="complexity-algorithm-icon">

            <ComplexityIcon
              algorithm={algorithm.id}
            />

          </div>

          <div>

            <span className="complexity-eyebrow">
              DETAILED COMPLEXITY ANALYSIS
            </span>

            <h3>{algorithm.name}</h3>

            <p>{algorithm.application}</p>

          </div>

        </div>

        <span className="complexity-source-label">
          {algorithm.source}
        </span>

      </div>

      {/* OPERATION COMPLEXITY TABLE */}

      <div
        className="complexity-table-scroll"
        role="region"
        aria-label={
          `${algorithm.name} operation complexity table`
        }
        tabIndex={0}
      >

        <table className="complexity-table">

          <caption>
            Time and auxiliary space complexity
            for individual operations
          </caption>

          <thead>

            <tr>
              <th scope="col">Operation</th>
              <th scope="col">Best Case</th>
              <th scope="col">Average Case</th>
              <th scope="col">Worst Case</th>
              <th scope="col">Auxiliary Space</th>
            </tr>

          </thead>

          <tbody>

            {algorithm.operations.map(operation => (

              <tr key={operation.name}>

                <th scope="row">
                  {operation.name}
                </th>

                <td>
                  <span className="complexity-best">
                    {operation.best}
                  </span>
                </td>

                <td>
                  <span className="complexity-average">
                    {operation.average}
                  </span>
                </td>

                <td>
                  <span className="complexity-worst">
                    {operation.worst}
                  </span>
                </td>

                <td>
                  <span className="complexity-space">
                    {operation.auxiliarySpace}
                  </span>
                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

      {/* OPERATION EXPLANATIONS */}

      <div className="complexity-explanations">

        <h4>Understanding Each Operation</h4>

        <div className="complexity-explanation-list">

          {algorithm.operations.map(
            (operation, index) => (

              <div
                className="complexity-explanation-item"
                key={operation.name}
              >

                <span
                  className="complexity-operation-number"
                  aria-hidden="true"
                >
                  {String(index + 1).padStart(2, '0')}
                </span>

                <div>

                  <strong>{operation.name}</strong>

                  <p>{operation.explanation}</p>

                </div>

              </div>

            )
          )}

        </div>

      </div>

      {/* ADVANTAGES AND LIMITATIONS */}

      <div className="complexity-tradeoff-grid">

        <div className="complexity-advantages">

          <h4>
            <span aria-hidden="true">✓</span>
            Advantages
          </h4>

          <ul>

            {algorithm.advantages.map(advantage => (
              <li key={advantage}>
                {advantage}
              </li>
            ))}

          </ul>

        </div>

        <div className="complexity-limitations">

          <h4>
            <span aria-hidden="true">!</span>
            Limitations
          </h4>

          <ul>

            {algorithm.limitations.map(limitation => (
              <li key={limitation}>
                {limitation}
              </li>
            ))}

          </ul>

        </div>

      </div>

      {/* ALGORITHM SELECTION JUSTIFICATION */}

      <div className="complexity-justification">

        <span className="complexity-eyebrow">
          DESIGN DECISION
        </span>

        <h4>
          Why ResumeRank Uses {algorithm.name}
        </h4>

        <p>{algorithm.justification}</p>

      </div>

    </section>
  )
}

// ==========================================
// ALGORITHM APPLICATION WORKFLOW
// ==========================================

const WORKFLOW_STAGES = [
  {
    number: '01',
    algorithm: 'trie',
    name: 'Trie',
    title: 'Skill Dictionary',
    description:
      'Organize and look up normalized skills using character-based paths.',
  },
  {
    number: '02',
    algorithm: 'hash',
    name: 'Hash Table',
    title: 'Qualification Matching',
    description:
      'Compare candidate qualifications against job requirements and prevent duplicate matches.',
  },
  {
    number: '03',
    algorithm: 'merge',
    name: 'Merge Sort',
    title: 'Complete Ranking',
    description:
      'Order evaluated candidates by descending score with deterministic ID-based tie-breaking.',
  },
  {
    number: '04',
    algorithm: 'heap',
    name: 'Max Heap',
    title: 'Priority Shortlisting',
    description:
      'Extract the highest-priority candidates and verify shortlist consistency against the complete ranking.',
  },
] as const

function AlgorithmWorkflow() {

  return (
    <section
      className="complexity-workflow"
      aria-label="Algorithm application workflow"
    >

      <div className="complexity-subsection-heading">

        <span className="complexity-eyebrow">
          SYSTEM ARCHITECTURE
        </span>

        <h3>How the Algorithms Work Together</h3>

        <p>
          Each algorithm addresses a different
          computational requirement within the
          candidate evaluation system.
        </p>

      </div>

      <div className="complexity-workflow-grid">

        {WORKFLOW_STAGES.map(stage => (

          <div
            key={stage.algorithm}
            className={[
              'complexity-workflow-card',
              `complexity-theme-${stage.algorithm}`,
            ].join(' ')}
          >

            <div className="complexity-workflow-top">

              <div className="complexity-algorithm-icon">

                <ComplexityIcon
                  algorithm={stage.algorithm}
                />

              </div>

              <span className="complexity-workflow-number">
                {stage.number}
              </span>

            </div>

            <span className="complexity-workflow-algorithm">
              {stage.name}
            </span>

            <h4>{stage.title}</h4>

            <p>{stage.description}</p>

          </div>

        ))}

      </div>

      <div className="complexity-workflow-note">

        <strong>Ranking consistency</strong>

        <p>
          Merge Sort and Max Heap independently
          process evaluated candidate scores.
          Their ranking outputs are compared to
          verify that the shortlisted candidates
          match the corresponding leading
          candidates in the complete ranking.
        </p>

      </div>

    </section>
  )
}

// ==========================================
// COMPLEXITY REFERENCE
// ==========================================

function ComplexityReference() {

  return (
    <section
      className="complexity-reference"
      aria-label="Complexity notation reference"
    >

      <div className="complexity-subsection-heading">

        <span className="complexity-eyebrow">
          LEARNING RESOURCES
        </span>

        <h3>Understanding Complexity Notation</h3>

        <p>
          Mathematical notation describes how
          computational requirements grow with
          input size.
        </p>

      </div>

      {/* ASYMPTOTIC NOTATIONS */}

      <div className="complexity-notation-grid">

        <div className="complexity-notation-card">

          <span className="complexity-notation-symbol">
            O
          </span>

          <h4>Big-O</h4>

          <strong>Asymptotic Upper Bound</strong>

          <p>
            Describes an upper bound on how
            quickly a function grows for
            sufficiently large inputs.
          </p>

          <small>
            Example: O(n log n)
          </small>

        </div>

        <div className="complexity-notation-card">

          <span className="complexity-notation-symbol">
            Ω
          </span>

          <h4>Big-Omega</h4>

          <strong>Asymptotic Lower Bound</strong>

          <p>
            Describes a lower bound on how
            quickly a function grows for
            sufficiently large inputs.
          </p>

          <small>
            Example: Ω(n)
          </small>

        </div>

        <div className="complexity-notation-card">

          <span className="complexity-notation-symbol">
            Θ
          </span>

          <h4>Big-Theta</h4>

          <strong>Asymptotically Tight Bound</strong>

          <p>
            Describes a function whose upper
            and lower asymptotic growth bounds
            have the same order.
          </p>

          <small>
            Example: Θ(n log n)
          </small>

        </div>

      </div>

      <div className="complexity-notation-notice">

        <strong>
          Notation and execution cases are different
          concepts.
        </strong>

        <p>
          Big-O does not automatically mean worst
          case, and Big-Omega does not automatically
          mean best case. Upper, lower and tight
          bounds can describe best-case, average-case
          or worst-case growth functions.
        </p>

      </div>

      {/* TIME AND SPACE DEFINITIONS */}

      <div className="complexity-definition-grid">

        <div>

          <h4>Time Complexity</h4>

          <p>
            Describes how the amount of computational
            work grows as the input becomes larger.
          </p>

        </div>

        <div>

          <h4>Space Complexity</h4>

          <p>
            Describes how memory requirements grow
            with the input size.
          </p>

        </div>

        <div>

          <h4>Auxiliary Space</h4>

          <p>
            Describes additional working memory
            required beyond the existing input.
            Output storage is identified separately
            where relevant.
          </p>

        </div>

      </div>

      {/* VARIABLE DEFINITIONS */}

      <details className="complexity-expandable">

        <summary>

          <span>
            Mathematical Variables and Symbols
          </span>

          <span className="complexity-expandable-count">
            {COMPLEXITY_VARIABLES.length} definitions
          </span>

        </summary>

        <dl className="complexity-variable-grid">

          {COMPLEXITY_VARIABLES.map(variable => (

            <div
              className="complexity-variable-item"
              key={variable.symbol}
            >

              <dt>{variable.symbol}</dt>

              <dd>{variable.definition}</dd>

            </div>

          ))}

        </dl>

      </details>

      {/* IMPLEMENTATION NOTES */}

      <details className="complexity-expandable">

        <summary>

          <span>
            Implementation Assumptions and Notes
          </span>

          <span className="complexity-expandable-count">
            {COMPLEXITY_NOTES.length} notes
          </span>

        </summary>

        <ul className="complexity-notes-list">

          {COMPLEXITY_NOTES.map(note => (
            <li key={note}>{note}</li>
          ))}

        </ul>

      </details>

    </section>
  )
}

// ==========================================
// MAIN COMPARISON COMPONENT
// ==========================================

function ComplexityComparison() {

  const [
    selectedAlgorithmId,
    setSelectedAlgorithmId,
  ] = useState<ComplexityAlgorithmId>('heap')

  const selectedAlgorithm =
    ALGORITHM_COMPLEXITIES.find(
      algorithm =>
        algorithm.id === selectedAlgorithmId
    ) ?? ALGORITHM_COMPLEXITIES[0]

  return (
    <section
      className="complexity-comparison"
      aria-label="Algorithm complexity analysis"
    >

      {/* MAIN HEADER */}

      <header className="complexity-section-header">

        <div>

          <span className="complexity-eyebrow">
            PERFORMANCE AND EFFICIENCY
          </span>

          <h2>Algorithm Complexity Analysis</h2>

          <p>
            Explore the computational efficiency,
            memory requirements and design decisions
            behind ResumeRank's four core algorithms.
          </p>

        </div>

        <div className="complexity-header-icon">

          <svg
            width="42"
            height="42"
            viewBox="0 0 40 40"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >

            <path d="M6 5V34H35" />

            <path d="M10 28L17 21L23 24L34 9" />

            <path d="M27 9H34V16" />

            <circle cx="17" cy="21" r="2" />

            <circle cx="23" cy="24" r="2" />

          </svg>

        </div>

      </header>

      {/* SUMMARY CARDS */}

      <div
        className="complexity-summary-grid"
        role="group"
        aria-label="Select algorithm complexity details"
      >

        {ALGORITHM_COMPLEXITIES.map(algorithm => (

          <AlgorithmSummaryCard
            key={algorithm.id}
            algorithm={algorithm}
            selected={
              selectedAlgorithmId === algorithm.id
            }
            onSelect={() =>
              setSelectedAlgorithmId(algorithm.id)
            }
          />

        ))}

      </div>

      {/* SELECTED ALGORITHM DETAILS */}

      <ComplexityDetails
        algorithm={selectedAlgorithm}
      />

      {/* INTERACTIVE GRAPH */}

      <ComplexityGraph />

      {/* SYSTEM APPLICATION */}

      <AlgorithmWorkflow />

      {/* EDUCATIONAL REFERENCE */}

      <ComplexityReference />

      {/* FINAL DISCLAIMER */}

      <div className="complexity-final-notice">

        <span
          className="complexity-notice-icon"
          aria-hidden="true"
        >
          i
        </span>

        <div>

          <h4>About These Complexity Estimates</h4>

          <p>
            These estimates describe the underlying
            C++ data structures and algorithms under
            the stated assumptions. They do not
            include document parsing, AI analysis,
            database operations, network requests
            or educational visualization overhead.
          </p>

        </div>

      </div>

    </section>
  )
}

export default ComplexityComparison
