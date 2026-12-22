import './TrieVisualizer.css'

import { useState } from 'react'

import {
  TRIE_CHAR_COUNT,
  MAX_TRIE_WORDS,
  MAX_TRIE_WORD_LENGTH,
  DEFAULT_TRIE_SKILLS,
  DEFAULT_TRIE_QUERY,
  generateTrieTrace,
} from '../../algorithms/trie'

import type {
  TrieQueryMode,
} from '../../algorithms/trie'

import TrieTree from './TrieTree'
import PlaybackControls from './PlaybackControls'
import { usePlayback } from './usePlayback'

// ==========================================
// QUERY MODES
// ==========================================

const QUERY_MODES: {
  id: TrieQueryMode
  title: string
  description: string
}[] = [
  {
    id: 'exact',
    title: 'Exact Search',
    description:
      'Find a complete skill stored in the Trie.',
  },
  {
    id: 'prefix',
    title: 'Prefix Search',
    description:
      'Check whether a character path exists.',
  },
  {
    id: 'suggestions',
    title: 'Autocomplete',
    description:
      'Collect all stored skills matching a prefix.',
  },
]

const DEFAULT_MODE: TrieQueryMode = 'suggestions'

// ==========================================
// DISPLAY UTILITIES
// ==========================================

function displayCharacter(
  character: string
): string {
  if (character === '') return 'Root'
  if (character === ' ') return 'Space'
  if (character === '\t') return 'Tab'
  if (character === '\n') return 'Newline'
  if (character === '\r') return 'Carriage return'

  const ascii = character.charCodeAt(0)

  if (ascii < 32 || ascii === 127) {
    return `ASCII ${ascii}`
  }

  return character
}

function displayAction(
  action: string
): string {
  switch (action) {
    case 'insert':
      return 'Insertion'

    case 'exact':
      return 'Exact Search'

    case 'prefix':
      return 'Prefix Search'

    case 'suggestions':
      return 'Autocomplete'

    default:
      return 'Idle'
  }
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function TrieVisualizer() {
  const [skills, setSkills] = useState<string[]>([
    ...DEFAULT_TRIE_SKILLS,
  ])

  const [query, setQuery] = useState(
    DEFAULT_TRIE_QUERY
  )

  const [mode, setMode] =
    useState<TrieQueryMode>(DEFAULT_MODE)

  const [trace, setTrace] = useState(() =>
    generateTrieTrace(
      DEFAULT_TRIE_SKILLS,
      DEFAULT_TRIE_QUERY,
      DEFAULT_MODE
    )
  )

  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')

  const [selectedNodeId, setSelectedNodeId] =
    useState<number | null>(null)

  const playback = usePlayback(
    trace.steps.length
  )

  const step =
    trace.steps[playback.currentStep]

  const counters = step.counters

  const storedNodes = step.nodes.filter(
    node => node.isEnd
  )

  const currentDepth = Math.max(
    0,
    ...step.nodes.map(node => node.depth)
  )

  const selectedNode = step.nodes.find(
    node => node.id === selectedNodeId
  )

  const inspectedNode =
    selectedNode ??
    step.nodes.find(
      node => node.id === step.activeNodeId
    )

  const inspectedChildren = inspectedNode
    ? Object.entries(inspectedNode.children)
        .sort(
          ([first], [second]) =>
            Number(first) - Number(second)
        )
        .map(([, childId]) =>
          step.nodes.find(
            node => node.id === childId
          )
        )
        .filter(
          child => child !== undefined
        )
    : []

  const activePathNodes = step.activePath
    .map(id =>
      step.nodes.find(node => node.id === id)
    )
    .filter(node => node !== undefined)

  const executedMode = QUERY_MODES.find(
    item => item.id === trace.queryMode
  )

  // ========================================
  // DATASET MANAGEMENT
  // ========================================

  function markChanged() {
    playback.pause()

    setDirty(true)
    setError('')
  }

  function updateSkill(
    index: number,
    value: string
  ) {
    setSkills(previous =>
      previous.map((skill, position) =>
        position === index ? value : skill
      )
    )

    markChanged()
  }

  function addSkill() {
    if (skills.length >= MAX_TRIE_WORDS) {
      return
    }

    setSkills(previous => [
      ...previous,
      '',
    ])

    markChanged()
  }

  function removeSkill(index: number) {
    setSkills(previous =>
      previous.filter(
        (_, position) => position !== index
      )
    )

    markChanged()
  }

  function updateQuery(value: string) {
    setQuery(value)
    markChanged()
  }

  function updateMode(value: TrieQueryMode) {
    setMode(value)
    markChanged()
  }

  function generateExecution() {
    try {
      const nextTrace = generateTrieTrace(
        skills,
        query,
        mode
      )

      playback.reset()

      setTrace(nextTrace)
      setSelectedNodeId(null)

      setDirty(false)
      setError('')
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to generate Trie execution.'
      )
    }
  }

  function restoreDefaults() {
    const nextTrace = generateTrieTrace(
      DEFAULT_TRIE_SKILLS,
      DEFAULT_TRIE_QUERY,
      DEFAULT_MODE
    )

    playback.reset()

    setSkills([
      ...DEFAULT_TRIE_SKILLS,
    ])

    setQuery(DEFAULT_TRIE_QUERY)
    setMode(DEFAULT_MODE)

    setTrace(nextTrace)

    setSelectedNodeId(null)
    setDirty(false)
    setError('')
  }

  function selectNode(nodeId: number) {
    setSelectedNodeId(previous =>
      previous === nodeId
        ? null
        : nodeId
    )
  }

  // ========================================
  // OPERATION METRICS
  // ========================================

  const metrics = [
    {
      label: 'Total Nodes',
      value: step.nodes.length,
    },
    {
      label: 'Stored Skills',
      value: storedNodes.length,
    },
    {
      label: 'Nodes Created',
      value: counters.nodesCreated,
    },
    {
      label: 'Nodes Reused',
      value: counters.nodesReused,
    },
    {
      label: 'Character Checks',
      value: counters.characterChecks,
    },
    {
      label: 'Duplicates Prevented',
      value: counters.duplicates,
    },
    {
      label: 'Query Traversals',
      value: counters.queryTraversals,
    },
    {
      label: 'Collection Visits',
      value: counters.collectionVisits,
    },
    {
      label: 'Suggestions Found',
      value: counters.suggestionsFound,
    },
  ]

  // ========================================
  // RESULT DISPLAY
  // ========================================

  function getResultTitle(): string {
    if (step.queryResult === null) {
      return 'Pending'
    }

    if (trace.queryMode === 'suggestions') {
      return step.queryResult
        ? 'Suggestions Found'
        : 'No Suggestions'
    }

    if (trace.queryMode === 'prefix') {
      return step.queryResult
        ? 'Prefix Found'
        : 'Prefix Not Found'
    }

    return step.queryResult
      ? 'Exact Skill Found'
      : 'Exact Skill Not Found'
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="trie-visualizer">

      {/* DATASET CONFIGURATION */}

      <section className="trie-panel">
        <div className="trie-panel-heading">
          <div>
            <h3>Configure Skill Dictionary</h3>

            <p>
              Build a custom Trie and explore
              how technical skills are stored
              and searched.
            </p>
          </div>

          <button
            type="button"
            className="trie-secondary-button"
            onClick={restoreDefaults}
          >
            Restore Defaults
          </button>
        </div>

        <div className="trie-configuration-grid">

          {/* DICTIONARY EDITOR */}

          <div className="trie-dictionary-editor">
            <div className="trie-editor-heading">
              <h4>Skill Dictionary</h4>

              <span>
                {skills.length}/{MAX_TRIE_WORDS}
              </span>
            </div>

            <p>
              Skills are inserted one at a time.
              Common prefixes share existing nodes.
            </p>

            <div className="trie-skill-list">
              {skills.length === 0 && (
                <div className="trie-empty">
                  No skills added.
                </div>
              )}

              {skills.map((skill, index) => (
                <div
                  className="trie-skill-row"
                  key={index}
                >
                  <span className="trie-skill-number">
                    {index + 1}
                  </span>

                  <input
                    type="text"
                    value={skill}
                    maxLength={MAX_TRIE_WORD_LENGTH}
                    placeholder="Enter skill"
                    aria-label={`Dictionary skill ${index + 1}`}
                    onChange={event =>
                      updateSkill(
                        index,
                        event.target.value
                      )
                    }
                  />

                  <button
                    type="button"
                    className="trie-remove-button"
                    aria-label={`Remove dictionary skill ${index + 1}`}
                    onClick={() =>
                      removeSkill(index)
                    }
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="trie-add-button"
              disabled={
                skills.length >= MAX_TRIE_WORDS
              }
              onClick={addSkill}
            >
              + Add Skill
            </button>
          </div>

          {/* QUERY CONFIGURATION */}

          <div className="trie-query-editor">
            <h4>Query Configuration</h4>

            <label
              className="trie-input-label"
              htmlFor="trie-search-query"
            >
              Search Query
            </label>

            <input
              id="trie-search-query"
              type="text"
              className="trie-query-input"
              value={query}
              maxLength={MAX_TRIE_WORD_LENGTH}
              placeholder="Enter skill or prefix"
              onChange={event =>
                updateQuery(event.target.value)
              }
            />

            <div
              className="trie-mode-options"
              role="group"
              aria-label="Trie query mode"
            >
              {QUERY_MODES.map(item => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={mode === item.id}
                  className={[
                    'trie-mode-button',

                    mode === item.id
                      ? 'trie-mode-active'
                      : '',
                  ].join(' ')}
                  onClick={() =>
                    updateMode(item.id)
                  }
                >
                  <strong>{item.title}</strong>

                  <span>
                    {item.description}
                  </span>
                </button>
              ))}
            </div>

            <div className="trie-notice">
              Exact search is used by the
              production ranking engine.
              Prefix search and autocomplete
              demonstrate additional Trie
              capabilities.
            </div>
          </div>
        </div>

        <div className="trie-dataset-actions">
          <button
            type="button"
            className="trie-primary-button"
            onClick={generateExecution}
          >
            Generate Execution
          </button>
        </div>

        {error && (
          <div
            className="trie-error"
            role="alert"
          >
            {error}
          </div>
        )}

        {dirty && (
          <div
            className="trie-notice"
            role="status"
          >
            Dataset changed. Generate a new
            execution to apply your changes.
            The current visualization represents
            the previous configuration.
          </div>
        )}
      </section>

      {/* OPERATION METRICS */}

      <section
        className="trie-metrics"
        aria-label="Trie operation metrics"
      >
        {metrics.map(metric => (
          <div
            className="trie-metric"
            key={metric.label}
          >
            <span>{metric.label}</span>

            <strong>{metric.value}</strong>
          </div>
        ))}
      </section>

      {/* STRING NORMALIZATION */}

      <section className="trie-panel">
        <div className="trie-panel-heading">
          <div>
            <h3>String Normalization</h3>

            <p>
              Prepare skill names using the
              original C++ normalization rules.
            </p>
          </div>

          <span className="trie-phase">
            {displayAction(step.action)}
          </span>
        </div>

        {step.action === 'none' ? (
          <div className="trie-empty">
            <strong>No active input</strong>

            <p>
              Advance execution to observe
              string normalization.
            </p>
          </div>
        ) : (
          <div className="trie-normalization">
            <div className="trie-normalization-value">
              <span>Original value</span>

              <code>
                {JSON.stringify(
                  step.originalValue
                )}
              </code>
            </div>

            <span
              className="trie-normalization-arrow"
              aria-hidden="true"
            >
              →
            </span>

            <div className="trie-normalization-value">
              <span>Normalized value</span>

              <code>
                {step.phase === 'query-start'
                  ? 'Pending'
                  : JSON.stringify(
                      step.normalizedValue
                    )}
              </code>
            </div>
          </div>
        )}

        <div className="trie-normalization-rules">
          <span>ASCII lowercase</span>
          <span>Remove non-ASCII characters</span>
          <span>Preserve technical punctuation</span>
          <span>Trim surrounding whitespace</span>
        </div>
      </section>

      {/* CHARACTER TRAVERSAL */}

      <section className="trie-panel">
        <div className="trie-panel-heading">
          <div>
            <h3>Character Traversal</h3>

            <p>
              Observe how the Trie accesses
              character-indexed child nodes.
            </p>
          </div>
        </div>

        {step.action === 'none' ||
        step.normalizedValue === '' ? (
          <div className="trie-empty">
            No active character sequence.
          </div>
        ) : (
          <div className="trie-character-sequence">
            {step.normalizedValue
              .split('')
              .map((character, index) => (
                <div
                  key={index}
                  className={[
                    'trie-character-cell',

                    index < step.characterIndex
                      ? 'trie-character-processed'
                      : '',

                    index === step.characterIndex
                      ? 'trie-character-active'
                      : '',
                  ].join(' ')}
                >
                  <strong>
                    {displayCharacter(character)}
                  </strong>

                  <span>
                    {character.charCodeAt(0)}
                  </span>
                </div>
              ))}
          </div>
        )}

        <div className="trie-character-details">
          <div>
            <span>Current Character</span>

            <strong>
              {step.activeCharacter === null
                ? '—'
                : displayCharacter(
                    step.activeCharacter
                  )}
            </strong>
          </div>

          <div>
            <span>ASCII Index</span>

            <strong>
              {step.activeCharacter === null
                ? '—'
                : step.activeCharacter.charCodeAt(0)}
            </strong>
          </div>

          <div>
            <span>Available Child Slots</span>

            <strong>{TRIE_CHAR_COUNT}</strong>
          </div>
        </div>
      </section>

      {/* INTERACTIVE TRIE TREE */}

      <section className="trie-panel">
        <div className="trie-panel-heading">
          <div>
            <h3>Interactive Trie Tree</h3>

            <p>
              Shared prefixes reuse nodes.
              Terminal markers identify complete
              stored skills.
            </p>
          </div>

          <span className="trie-phase">
            Depth {currentDepth}
          </span>
        </div>

        <TrieTree
          nodes={step.nodes}
          activeNodeId={step.activeNodeId}
          activePath={step.activePath}
          selectedNodeId={
            selectedNode
              ? selectedNode.id
              : null
          }
          onSelectNode={selectNode}
        />
      </section>

      {/* NODE INSPECTOR */}

      <section className="trie-panel">
        <div className="trie-panel-heading">
          <div>
            <h3>Node Inspector</h3>

            <p>
              Inspect the active node or
              manually select any tree node.
            </p>
          </div>

          {selectedNodeId !== null && (
            <button
              type="button"
              className="trie-secondary-button"
              onClick={() =>
                setSelectedNodeId(null)
              }
            >
              Follow Execution
            </button>
          )}
        </div>

        {inspectedNode ? (
          <>
            <div className="trie-inspector-status">
              {selectedNode
                ? 'Manual inspection'
                : 'Following execution'}
            </div>

            <div className="trie-inspector-grid">
              <div>
                <span>Node ID</span>

                <strong>
                  {inspectedNode.id}
                </strong>
              </div>

              <div>
                <span>Character</span>

                <strong>
                  {displayCharacter(
                    inspectedNode.character
                  )}
                </strong>
              </div>

              <div>
                <span>Prefix</span>

                <strong>
                  {inspectedNode.id === 0
                    ? '(root)'
                    : JSON.stringify(
                        inspectedNode.prefix
                      )}
                </strong>
              </div>

              <div>
                <span>ASCII Index</span>

                <strong>
                  {inspectedNode.id === 0
                    ? 'N/A'
                    : inspectedNode.character.charCodeAt(0)}
                </strong>
              </div>

              <div>
                <span>Depth</span>

                <strong>
                  {inspectedNode.depth}
                </strong>
              </div>

              <div>
                <span>End of Word</span>

                <strong
                  className={
                    inspectedNode.isEnd
                      ? 'trie-positive'
                      : ''
                  }
                >
                  {inspectedNode.isEnd
                    ? 'Yes'
                    : 'No'}
                </strong>
              </div>

              <div>
                <span>Occupied Child Slots</span>

                <strong>
                  {inspectedChildren.length}
                  /128
                </strong>
              </div>

              <div>
                <span>Parent Node</span>

                <strong>
                  {inspectedNode.parentId === null
                    ? 'None'
                    : inspectedNode.parentId}
                </strong>
              </div>
            </div>

            <div className="trie-children-panel">
              <h4>Existing Children</h4>

              {inspectedChildren.length === 0 ? (
                <p>No child nodes.</p>
              ) : (
                <div className="trie-child-list">
                  {inspectedChildren.map(child => (
                    <button
                      key={child.id}
                      type="button"
                      className="trie-child-button"
                      aria-label={`Inspect child ${JSON.stringify(child.prefix)}`}
                      onClick={() =>
                        setSelectedNodeId(child.id)
                      }
                    >
                      <strong>
                        {displayCharacter(
                          child.character
                        )}
                      </strong>

                      <span>
                        ASCII{' '}
                        {child.character.charCodeAt(0)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="trie-empty">
            <strong>No node selected</strong>

            <p>
              Select a tree node to inspect
              its properties.
            </p>
          </div>
        )}
      </section>

      {/* ACTIVE TRAVERSAL PATH */}

      <section className="trie-panel">
        <div className="trie-panel-heading">
          <div>
            <h3>Active Traversal Path</h3>

            <p>
              Follow the current route from
              the root through the Trie.
            </p>
          </div>
        </div>

        {activePathNodes.length === 0 ? (
          <div className="trie-empty">
            No active traversal path.
          </div>
        ) : (
          <div className="trie-path-scroll">
            <div className="trie-path">
              {activePathNodes.map(
                (node, index) => (
                  <div
                    className="trie-path-item"
                    key={node.id}
                  >
                    {index > 0 && (
                      <span
                        className="trie-path-arrow"
                        aria-hidden="true"
                      >
                        →
                      </span>
                    )}

                    <div
                      className={[
                        'trie-path-node',

                        node.id === step.activeNodeId
                          ? 'trie-path-node-active'
                          : '',
                      ].join(' ')}
                    >
                      {displayCharacter(
                        node.character
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </section>

      {/* CURRENT OPERATION */}

      <section className="trie-step-panel">
        <span className="trie-step-label">
          CURRENT OPERATION
        </span>

        <h3>{step.operation}</h3>

        <p>{step.description}</p>

        <pre>
          <code>{step.codeLine}</code>
        </pre>
      </section>

      {/* PLAYBACK CONTROLS */}

      <PlaybackControls
        controller={playback}
      />

      {/* QUERY RESULTS */}

      <section className="trie-panel">
        <div className="trie-panel-heading">
          <div>
            <h3>Trie Query Results</h3>

            <p>
              Examine the result of the
              selected search operation.
            </p>
          </div>

          <span className="trie-phase">
            {executedMode?.title}
          </span>
        </div>

        <div className="trie-result-query">
          <div>
            <span>Executed Query</span>

            <code>
              {JSON.stringify(
                trace.normalizedQuery
              )}
            </code>
          </div>

          <div>
            <span>Query Mode</span>

            <strong>
              {executedMode?.title}
            </strong>
          </div>
        </div>

        <div
          className={[
            'trie-result-status',

            step.queryResult === null
              ? 'trie-result-pending'
              : step.queryResult
                ? 'trie-result-success'
                : 'trie-result-failure',
          ].join(' ')}
          role="status"
        >
          <span>Query Result</span>

          <strong>
            {getResultTitle()}
          </strong>
        </div>

        {trace.queryMode === 'suggestions' && (
          <div className="trie-suggestions-panel">
            <div className="trie-editor-heading">
              <h4>Autocomplete Suggestions</h4>

              <span>
                {step.suggestions.length} found
              </span>
            </div>

            {step.suggestions.length === 0 ? (
              <p className="trie-muted">
                {step.queryResult === false
                  ? 'No matching skills found.'
                  : 'Suggestions will appear during recursive collection.'}
              </p>
            ) : (
              <div className="trie-suggestion-list">
                {step.suggestions.map(
                  (suggestion, index) => (
                    <div
                      className="trie-suggestion"
                      key={suggestion}
                    >
                      <span>{index + 1}</span>

                      <strong>
                        {suggestion}
                      </strong>
                    </div>
                  )
                )}
              </div>
            )}

            <p className="trie-muted">
              Suggestions follow ascending ASCII
              traversal order, matching the
              original C++ implementation.
            </p>
          </div>
        )}

        {playback.isComplete && (
          <div
            className="trie-complete"
            role="status"
          >
            Trie execution complete.
          </div>
        )}
      </section>

      {/* STORED DICTIONARY */}

      <section className="trie-panel">
        <div className="trie-panel-heading">
          <div>
            <h3>Stored Skill Dictionary</h3>

            <p>
              All unique complete words
              currently stored in the Trie.
            </p>
          </div>

          <span className="trie-phase">
            {storedNodes.length} skills
          </span>
        </div>

        {storedNodes.length === 0 ? (
          <div className="trie-empty">
            No complete words stored yet.
          </div>
        ) : (
          <div className="trie-stored-skills">
            {storedNodes
              .map(node => node.prefix)
              .sort()
              .map(skill => (
                <span
                  className="trie-stored-skill"
                  key={skill}
                >
                  {skill}
                </span>
              ))}
          </div>
        )}
      </section>

      {/* TRIE STATISTICS */}

      <section className="trie-panel">
        <div className="trie-panel-heading">
          <div>
            <h3>Trie Statistics</h3>

            <p>
              Examine dictionary structure,
              node reuse and storage.
            </p>
          </div>
        </div>

        <div className="trie-statistics-grid">
          <div>
            <span>Total Nodes</span>

            <strong>
              {step.nodes.length}
            </strong>
          </div>

          <div>
            <span>Total Edges</span>

            <strong>
              {step.nodes.length - 1}
            </strong>
          </div>

          <div>
            <span>Complete Words</span>

            <strong>
              {storedNodes.length}
            </strong>
          </div>

          <div>
            <span>Maximum Depth</span>

            <strong>
              {currentDepth}
            </strong>
          </div>

          <div>
            <span>Insertion Attempts</span>

            <strong>
              {counters.insertionAttempts}
            </strong>
          </div>

          <div>
            <span>Successful Insertions</span>

            <strong>
              {counters.successfulInsertions}
            </strong>
          </div>

          <div>
            <span>Ignored Inputs</span>

            <strong>
              {counters.ignoredInputs}
            </strong>
          </div>

          <div>
            <span>Allocated C++ Child Slots</span>

            <strong>
              {(
                step.nodes.length *
                TRIE_CHAR_COUNT
              ).toLocaleString('en-US')}
            </strong>
          </div>

          <div>
            <span>Unused C++ Child Slots</span>

            <strong>
              {(
                step.nodes.length *
                TRIE_CHAR_COUNT -
                (step.nodes.length - 1)
              ).toLocaleString('en-US')}
            </strong>
          </div>
        </div>

        <div className="trie-formula">
          <code>
            Total child slots = Total nodes × 128
          </code>
        </div>

        <p className="trie-muted">
          The production C++ implementation
          allocates 128 child pointers per node.
          This visualization stores only existing
          child references.
        </p>
      </section>

      {/* COMPLEXITY ANALYSIS */}

      <section className="trie-panel">
        <div className="trie-panel-heading">
          <div>
            <h3>Complexity Analysis</h3>

            <p>
              Complexity of the original
              C++ Trie implementation.
            </p>
          </div>
        </div>

        <div className="trie-complexity-grid">
          <div>
            <span>Insertion</span>
            <strong>O(L)</strong>
          </div>

          <div>
            <span>Exact Search</span>
            <strong>O(L)</strong>
          </div>

          <div>
            <span>Prefix Search</span>
            <strong>O(P)</strong>
          </div>

          <div>
            <span>Autocomplete</span>
            <strong>O(P + 128V + C)</strong>
          </div>

          <div>
            <span>Trie Space</span>
            <strong>O(128N)</strong>
          </div>

          <div>
            <span>Recursive Stack</span>
            <strong>O(D)</strong>
          </div>
        </div>

        <p className="trie-muted">
          L represents the input string length,
          P the prefix length, V the number of
          visited subtree nodes, N the total
          number of Trie nodes, and D the maximum
          Trie depth.
        </p>

        <p className="trie-muted">
          C represents string copying,
          concatenation and result construction
          during autocomplete.
        </p>

        <div className="trie-notice">
          With a fixed ASCII alphabet, the
          Trie structure uses O(N) space.
          Autocomplete additionally requires
          memory for recursive strings and
          collected suggestions. Visualization
          snapshots introduce further memory
          overhead.
        </div>
      </section>
    </div>
  )
}
