import { useState } from 'react'

import {
  HASH_TABLE_SIZE,
  HASH_MULTIPLIER,
  DEFAULT_CANDIDATE_SKILLS,
  DEFAULT_REQUIRED_SKILLS,
  generateHashTableTrace,
} from '../../algorithms/hashTable'

import PlaybackControls from './PlaybackControls'
import { usePlayback } from './usePlayback'

import './HashTableVisualizer.css'

// ==========================================
// CONFIGURATION
// ==========================================

const MAX_SKILLS = 30
const MAX_SKILL_LENGTH = 80

function formatNumber(value: number): string {
  return String(Number(value.toFixed(2)))
}

function displayCharacter(character: string): string {
  if (character === ' ') return 'Space'
  if (character === '\t') return 'Tab'
  if (character === '\n') return 'Newline'
  if (character === '\r') return 'Carriage return'

  return character
}

// ==========================================
// REUSABLE SKILL EDITOR
// ==========================================

interface SkillEditorProps {
  title: string
  description: string
  prefix: string
  skills: string[]
  onChange: (skills: string[]) => void
}

function SkillEditor({
  title,
  description,
  prefix,
  skills,
  onChange,
}: SkillEditorProps) {
  function updateSkill(
    index: number,
    value: string
  ) {
    onChange(
      skills.map((skill, position) =>
        position === index ? value : skill
      )
    )
  }

  function removeSkill(index: number) {
    onChange(
      skills.filter(
        (_, position) => position !== index
      )
    )
  }

  return (
    <div className="hash-skill-editor">
      <div className="hash-editor-heading">
        <h4>{title}</h4>
        <span>{skills.length}/{MAX_SKILLS}</span>
      </div>

      <p>{description}</p>

      <div className="hash-skill-list">
        {skills.length === 0 && (
          <div className="hash-empty">
            No skills added.
          </div>
        )}

        {skills.map((skill, index) => (
          <div
            className="hash-skill-row"
            key={index}
          >
            <span className="hash-skill-number">
              {index + 1}
            </span>

            <input
              type="text"
              value={skill}
              maxLength={MAX_SKILL_LENGTH}
              placeholder="Enter skill"
              aria-label={`${prefix} skill ${index + 1}`}
              onChange={event =>
                updateSkill(
                  index,
                  event.target.value
                )
              }
            />

            <button
              type="button"
              className="hash-remove-button"
              aria-label={`Remove ${prefix.toLowerCase()} skill ${index + 1}`}
              onClick={() => removeSkill(index)}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="hash-add-button"
        disabled={skills.length >= MAX_SKILLS}
        onClick={() => onChange([...skills, ''])}
      >
        + Add Skill
      </button>
    </div>
  )
}

// ==========================================
// MAIN VISUALIZER
// ==========================================

export default function HashTableVisualizer() {
  const [candidateSkills, setCandidateSkills] =
    useState<string[]>([
      ...DEFAULT_CANDIDATE_SKILLS,
    ])

  const [requiredSkills, setRequiredSkills] =
    useState<string[]>([
      ...DEFAULT_REQUIRED_SKILLS,
    ])

  const [trace, setTrace] = useState(() =>
    generateHashTableTrace(
      DEFAULT_CANDIDATE_SKILLS,
      DEFAULT_REQUIRED_SKILLS
    )
  )

  const [error, setError] = useState('')
  const [dirty, setDirty] = useState(false)

  const [selectedBucket, setSelectedBucket] =
    useState<number | null>(null)

  const playback = usePlayback(
    trace.steps.length
  )

  const step =
    trace.steps[playback.currentStep]

  const counters = step.counters

  const occupiedBuckets =
    step.buckets.filter(
      bucket => bucket.length > 0
    ).length

  const longestChain = Math.max(
    0,
    ...step.buckets.map(
      bucket => bucket.length
    )
  )

  const loadFactor =
    counters.successfulInsertions /
    HASH_TABLE_SIZE

  const displayedBucket =
    selectedBucket ?? step.activeBucket

  const displayedChain =
    displayedBucket === null
      ? []
      : step.buckets[displayedBucket]

  // ========================================
  // DATASET MANAGEMENT
  // ========================================

  function markChanged() {
    playback.pause()
    setDirty(true)
    setError('')
  }

  function updateCandidateSkills(
    skills: string[]
  ) {
    setCandidateSkills(skills)
    markChanged()
  }

  function updateRequiredSkills(
    skills: string[]
  ) {
    setRequiredSkills(skills)
    markChanged()
  }

  function generateExecution() {
    try {
      const nextTrace =
        generateHashTableTrace(
          candidateSkills,
          requiredSkills
        )

      playback.reset()

      setTrace(nextTrace)
      setSelectedBucket(null)
      setDirty(false)
      setError('')
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to generate execution.'
      )
    }
  }

  function restoreDefaults() {
    const defaultCandidates = [
      ...DEFAULT_CANDIDATE_SKILLS,
    ]

    const defaultRequirements = [
      ...DEFAULT_REQUIRED_SKILLS,
    ]

    playback.reset()

    setCandidateSkills(defaultCandidates)
    setRequiredSkills(defaultRequirements)

    setTrace(
      generateHashTableTrace(
        defaultCandidates,
        defaultRequirements
      )
    )

    setSelectedBucket(null)
    setDirty(false)
    setError('')
  }

  // ========================================
  // LIVE METRICS
  // ========================================

  const metrics = [
    {
      label: 'Total Buckets',
      value: HASH_TABLE_SIZE,
    },
    {
      label: 'Stored Skills',
      value: counters.successfulInsertions,
    },
    {
      label: 'Occupied Buckets',
      value: occupiedBuckets,
    },
    {
      label: 'Collisions',
      value: counters.collisions,
    },
    {
      label: 'Duplicates Prevented',
      value: counters.duplicates,
    },
    {
      label: 'Chain Comparisons',
      value: counters.chainComparisons,
    },
    {
      label: 'Hash Calculations',
      value: counters.hashCalculations,
    },
    {
      label: 'Searches',
      value: counters.searches,
    },
    {
      label: 'Successful Searches',
      value: counters.successfulSearches,
    },
    {
      label: 'Unsuccessful Searches',
      value: counters.unsuccessfulSearches,
    },
  ]

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="hash-visualizer">

      {/* DATASET CONFIGURATION */}

      <section className="hash-panel">
        <div className="hash-panel-heading">
          <div>
            <h3>Configure Skill Dataset</h3>

            <p>
              Enter candidate qualifications and
              required job skills to explore
              exact matching.
            </p>
          </div>

          <button
            type="button"
            className="hash-secondary-button"
            onClick={restoreDefaults}
          >
            Restore Defaults
          </button>
        </div>

        <div className="hash-editor-grid">
          <SkillEditor
            title="Candidate Skills"
            description="Skills inserted into the Hash Table."
            prefix="Candidate"
            skills={candidateSkills}
            onChange={updateCandidateSkills}
          />

          <SkillEditor
            title="Required Skills"
            description="Skills searched during qualification matching."
            prefix="Required"
            skills={requiredSkills}
            onChange={updateRequiredSkills}
          />
        </div>

        <div className="hash-dataset-actions">
          <button
            type="button"
            className="hash-primary-button"
            onClick={generateExecution}
          >
            Generate Execution
          </button>
        </div>

        {error && (
          <div
            className="hash-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {dirty && (
          <div
            className="hash-notice"
            role="status"
          >
            Dataset changed. Generate a new
            execution to apply your changes.
            The current visualization represents
            the previous dataset.
          </div>
        )}
      </section>

      {/* OPERATION METRICS */}

      <section
        className="hash-metrics"
        aria-label="Hash Table operation metrics"
      >
        {metrics.map(metric => (
          <div
            className="hash-metric"
            key={metric.label}
          >
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
          </div>
        ))}
      </section>

      {/* STRING NORMALIZATION */}

      <section className="hash-panel">
        <div className="hash-panel-heading">
          <div>
            <h3>String Normalization</h3>

            <p>
              Prepare skill names for
              case-insensitive exact matching.
            </p>
          </div>

          <span className="hash-phase">
            {step.action === 'none'
              ? 'Idle'
              : step.action === 'insert'
                ? 'Insertion'
                : 'Search'}
          </span>
        </div>

        {step.action === 'none' ? (
          <div className="hash-empty">
            <strong>No active skill</strong>

            <p>
              Advance the execution to observe
              string normalization.
            </p>
          </div>
        ) : (
          <div className="hash-normalization">
            <div className="hash-normalization-value">
              <span>Original value</span>

              <code>
                {JSON.stringify(
                  step.originalValue
                )}
              </code>
            </div>

            <span
              className="hash-normalization-arrow"
              aria-hidden="true"
            >
              →
            </span>

            <div className="hash-normalization-value">
              <span>Normalized value</span>

              <code>
                {step.phase === 'search-start'
                  ? 'Pending'
                  : JSON.stringify(
                      step.normalizedValue
                    )}
              </code>
            </div>
          </div>
        )}

        <div className="hash-normalization-rules">
          <span>ASCII lowercase</span>
          <span>Remove non-ASCII characters</span>
          <span>Trim spaces, tabs and line breaks</span>
        </div>
      </section>

      {/* HASH CALCULATION */}

      <section className="hash-panel">
        <div className="hash-panel-heading">
          <div>
            <h3>Polynomial Hash Calculation</h3>

            <p>
              Calculate the bucket index one
              character at a time.
            </p>
          </div>
        </div>

        <div className="hash-formula">
          <code>
            hash = (hash × {HASH_MULTIPLIER}
            {' + ASCII) % '}
            {HASH_TABLE_SIZE}
          </code>
        </div>

        {step.calculations.length === 0 ? (
          <div className="hash-empty">
            <strong>No active hash calculation</strong>

            <p>
              Character calculations appear
              during insertion and search.
            </p>
          </div>
        ) : (
          <>
            <div className="hash-calculation-scroll">
              <table className="hash-calculation-table">
                <thead>
                  <tr>
                    <th>Character</th>
                    <th>ASCII</th>
                    <th>Previous Hash</th>
                    <th>Calculation</th>
                    <th>New Hash</th>
                  </tr>
                </thead>

                <tbody>
                  {step.calculations.map(
                    (calculation, index) => (
                      <tr
                        key={index}
                        className={
                          index ===
                          step.calculations.length - 1
                            ? 'hash-calculation-active'
                            : ''
                        }
                      >
                        <td>
                          {displayCharacter(
                            calculation.character
                          )}
                        </td>

                        <td>
                          {calculation.ascii}
                        </td>

                        <td>
                          {calculation.previousHash}
                        </td>

                        <td>
                          <code>
                            (
                            {calculation.previousHash}
                            {' × 31 + '}
                            {calculation.ascii}
                            {') % 101'}
                          </code>
                        </td>

                        <td>
                          <strong>
                            {calculation.currentHash}
                          </strong>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>

            <div className="hash-current-value">
              <span>
                {step.activeBucket === null
                  ? 'Current hash'
                  : 'Final bucket index'}
              </span>

              <strong>{step.currentHash}</strong>
            </div>
          </>
        )}
      </section>

      {/* ALL 101 BUCKETS */}

      <section className="hash-panel">
        <div className="hash-panel-heading">
          <div>
            <h3>Hash Table Buckets</h3>

            <p>
              Inspect all 101 buckets.
              Select any bucket to view its chain.
            </p>
          </div>

          <span className="hash-phase">
            {occupiedBuckets}/101 occupied
          </span>
        </div>

        <div className="hash-bucket-grid">
          {step.buckets.map((bucket, index) => {
            const classes = [
              'hash-bucket',
            ]

            if (bucket.length > 0) {
              classes.push(
                'hash-bucket-occupied'
              )
            }

            if (bucket.length > 1) {
              classes.push(
                'hash-bucket-collision'
              )
            }

            if (step.activeBucket === index) {
              classes.push(
                'hash-bucket-active'
              )
            }

            if (selectedBucket === index) {
              classes.push(
                'hash-bucket-selected'
              )
            }

            return (
              <button
                type="button"
                key={index}
                className={classes.join(' ')}
                aria-label={`Bucket ${index}, ${bucket.length} entries`}
                aria-pressed={
                  selectedBucket === index
                }
                title={
                  bucket.length > 0
                    ? bucket.join(', ')
                    : 'Empty bucket'
                }
                onClick={() =>
                  setSelectedBucket(
                    selectedBucket === index
                      ? null
                      : index
                  )
                }
              >
                <span>{index}</span>

                <strong>
                  {bucket.length}
                </strong>
              </button>
            )
          })}
        </div>

        <div className="hash-legend">
          <span>
            <i className="hash-legend-empty" />
            Empty
          </span>

          <span>
            <i className="hash-legend-occupied" />
            Occupied
          </span>

          <span>
            <i className="hash-legend-collision" />
            Collision chain
          </span>

          <span>
            <i className="hash-legend-active" />
            Active bucket
          </span>
        </div>
      </section>

      {/* SEPARATE CHAINING */}

      <section className="hash-panel">
        <div className="hash-panel-heading">
          <div>
            <h3>Separate Chaining</h3>

            <p>
              Distinct values with the same
              hash are stored in the same
              bucket vector.
            </p>
          </div>

          {selectedBucket !== null && (
            <button
              type="button"
              className="hash-secondary-button"
              onClick={() =>
                setSelectedBucket(null)
              }
            >
              Follow Execution
            </button>
          )}
        </div>

        {displayedBucket === null ? (
          <div className="hash-empty">
            <strong>No bucket selected</strong>

            <p>
              Select a bucket or advance
              the execution.
            </p>
          </div>
        ) : (
          <>
            <div className="hash-chain-info">
              <span>
                Bucket {displayedBucket}
              </span>

              <span>
                {displayedChain.length}
                {' stored entries'}
              </span>

              <span>
                {selectedBucket === null
                  ? 'Following execution'
                  : 'Manual inspection'}
              </span>
            </div>

            <div className="hash-chain-scroll">
              <div className="hash-chain">
                <div className="hash-chain-head">
                  <span>Bucket</span>
                  <strong>
                    {displayedBucket}
                  </strong>
                </div>

                {displayedChain.length === 0 ? (
                  <>
                    <span
                      className="hash-chain-arrow"
                      aria-hidden="true"
                    >
                      →
                    </span>

                    <div className="hash-chain-empty">
                      Empty
                    </div>
                  </>
                ) : (
                  displayedChain.map(
                    (value, index) => (
                      <div
                        className="hash-chain-item"
                        key={`${index}-${value}`}
                      >
                        <span
                          className="hash-chain-arrow"
                          aria-hidden="true"
                        >
                          →
                        </span>

                        <div
                          className={[
                            'hash-chain-node',

                            displayedBucket ===
                              step.activeBucket &&
                            index ===
                              step.activeChainIndex

                              ? 'hash-chain-node-active'
                              : '',
                          ].join(' ')}
                        >
                          <strong>{value}</strong>

                          <span>
                            Index {index}
                          </span>
                        </div>
                      </div>
                    )
                  )
                )}
              </div>
            </div>

            <p className="hash-muted">
              The arrows illustrate vector
              entry order. The actual C++
              implementation uses vectors,
              not linked-list nodes.
            </p>
          </>
        )}
      </section>

      {/* CURRENT OPERATION */}

      <section className="hash-step-panel">
        <span className="hash-step-label">
          CURRENT OPERATION
        </span>

        <h3>{step.operation}</h3>

        <p>{step.description}</p>

        <pre>
          <code>{step.codeLine}</code>
        </pre>
      </section>

      {/* SHARED PLAYBACK CONTROLS */}

      <PlaybackControls
        controller={playback}
      />

      {/* QUALIFICATION MATCHING RESULTS */}

      <section className="hash-panel">
        <div className="hash-panel-heading">
          <div>
            <h3>Qualification Matching Results</h3>

            <p>
              Exact matches found through
              Hash Table searches.
            </p>
          </div>

          <span className="hash-phase">
            {step.processedRequirements}
            {' / '}
            {step.totalRequirements}
            {' processed'}
          </span>
        </div>

        <div className="hash-result-grid">
          <div className="hash-result-matched">
            <div className="hash-result-heading">
              <h4>Matched Skills</h4>

              <strong>
                {step.matchedSkills.length}
              </strong>
            </div>

            {step.matchedSkills.length === 0 ? (
              <p>No matched skills yet.</p>
            ) : (
              <div className="hash-result-list">
                {step.matchedSkills.map(skill => (
                  <div
                    className="hash-result-skill"
                    key={skill}
                  >
                    <span aria-hidden="true">
                      ✓
                    </span>

                    <strong>{skill}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="hash-result-missing">
            <div className="hash-result-heading">
              <h4>Missing Skills</h4>

              <strong>
                {step.missingSkills.length}
              </strong>
            </div>

            {step.missingSkills.length === 0 ? (
              <p>No missing skills identified yet.</p>
            ) : (
              <div className="hash-result-list">
                {step.missingSkills.map(skill => (
                  <div
                    className="hash-result-skill"
                    key={skill}
                  >
                    <span aria-hidden="true">
                      ×
                    </span>

                    <strong>{skill}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="hash-score-panel">
          <span>Final Skill Match Score</span>

          <strong className="hash-match-score">
            {!playback.isComplete
              ? 'Pending'
              : trace.matchPercentage === null
                ? 'N/A'
                : `${formatNumber(
                    trace.matchPercentage
                  )}%`}
          </strong>

          <div
            className="hash-score-track"
            role="progressbar"
            aria-label="Skill matching score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={
              playback.isComplete
                ? trace.matchPercentage ?? undefined
                : undefined
            }
          >
            <div
              className="hash-score-fill"
              style={{
                width: `${
                  playback.isComplete
                    ? trace.matchPercentage ?? 0
                    : 0
                }%`,
              }}
            />
          </div>

          <p>
            {step.matchedSkills.length}
            {' of '}
            {step.totalRequirements}
            {' unique required skills matched.'}
          </p>
        </div>

        {playback.isComplete && (
          <div
            className="hash-complete"
            role="status"
          >
            Qualification matching complete.
          </div>
        )}

        <p className="hash-muted">
          This percentage represents skill
          matching only, not the complete
          weighted candidate ranking score.
        </p>
      </section>

      {/* TABLE STATISTICS */}

      <section className="hash-panel">
        <div className="hash-panel-heading">
          <div>
            <h3>Hash Table Statistics</h3>

            <p>
              Examine storage utilization
              and collision behavior.
            </p>
          </div>
        </div>

        <div className="hash-statistics-grid">
          <div>
            <span>Table Capacity</span>
            <strong>{HASH_TABLE_SIZE}</strong>
          </div>

          <div>
            <span>Load Factor</span>
            <strong>
              {loadFactor.toFixed(3)}
            </strong>
          </div>

          <div>
            <span>Longest Chain</span>
            <strong>{longestChain}</strong>
          </div>

          <div>
            <span>Empty Buckets</span>
            <strong>
              {HASH_TABLE_SIZE - occupiedBuckets}
            </strong>
          </div>

          <div>
            <span>Insertion Attempts</span>
            <strong>
              {counters.insertionAttempts}
            </strong>
          </div>

          <div>
            <span>Ignored Inputs</span>
            <strong>
              {counters.ignoredInputs}
            </strong>
          </div>
        </div>

        <div className="hash-formula">
          <code>
            Load factor = Stored entries /
            Total buckets
          </code>
        </div>
      </section>

      {/* COMPLEXITY ANALYSIS */}

      <section className="hash-panel">
        <div className="hash-panel-heading">
          <div>
            <h3>Complexity Analysis</h3>

            <p>
              Complexity of the production
              C++ Hash Table implementation.
            </p>
          </div>
        </div>

        <div className="hash-complexity-grid">
          <div>
            <span>Hash Calculation</span>
            <strong>O(L)</strong>
          </div>

          <div>
            <span>Expected Search</span>
            <strong>O(L)</strong>
          </div>

          <div>
            <span>Expected Insertion</span>
            <strong>O(L)</strong>
          </div>

          <div>
            <span>Worst-case Search</span>
            <strong>O(nL)</strong>
          </div>

          <div>
            <span>Worst-case Insertion</span>
            <strong>O(nL)</strong>
          </div>

          <div>
            <span>Space Complexity</span>
            <strong>O(m + S)</strong>
          </div>
        </div>

        <p className="hash-muted">
          L represents the maximum relevant
          string length, n represents the
          number of stored entries, m represents
          the bucket count, and S represents
          the total stored string length.
        </p>

        <div className="hash-notice">
          Expected search and insertion costs
          assume short collision chains.
          Because the table has a fixed
          capacity of 101 buckets, performance
          can degrade as more entries accumulate.
          Execution snapshots require additional
          memory beyond the production algorithm.
        </div>
      </section>
    </div>
  )
}