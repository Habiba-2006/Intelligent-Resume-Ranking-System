import ComplexityComparison from '../components/dsa/ComplexityComparison'
import TrieVisualizer from '../components/dsa/TrieVisualizer'
import HashTableVisualizer from '../components/dsa/HashTableVisualizer'
import { useState } from 'react'
import MaxHeapVisualizer from '../components/dsa/MaxHeapVisualizer'
import MergeSortVisualizer from '../components/dsa/MergeSortVisualizer'
import './DSAExplorer.css'

type AlgorithmId =
  | 'heap'
  | 'merge'
  | 'hash'
  | 'trie'

interface Algorithm {
  id: AlgorithmId
  name: string
  category: string
  description: string
  source: string
  complexity: string
  application: string
  operations: string[]
}

const algorithms: Algorithm[] = [
  {
    id: 'heap',
    name: 'Max Heap',
    category: 'Priority Queue',
    description:
      'Identify the highest-scoring candidates through priority-based selection.',
    source: 'MaxHeap.h',
    complexity: 'O(log n) per extraction',
    application: 'Top-K candidate selection',
    operations: [
      'Candidate insertion',
      'Heapify up',
      'Extract maximum',
      'Heapify down',
      'Top-K selection',
    ],
  },
  {
    id: 'merge',
    name: 'Merge Sort',
    category: 'Sorting Algorithm',
    description:
      'Divide and merge candidate records to produce a complete descending ranking.',
    source: 'MergeSort.h',
    complexity: 'O(n log n)',
    application: 'Complete candidate ranking',
    operations: [
      'Recursive splitting',
      'Candidate comparison',
      'Merging sorted halves',
      'Score-based ordering',
      'ID-based tie breaking',
    ],
  },
  {
    id: 'hash',
    name: 'Hash Table',
    category: 'Hashing',
    description:
      'Store and retrieve normalized qualifications using custom polynomial hashing.',
    source: 'HashTable.h',
    complexity: 'Expected O(L) with short chains',
    application: 'Exact qualification matching',
    operations: [
      'Text normalization',
      'Hash calculation',
      'Bucket insertion',
      'Collision handling',
      'Exact searching',
    ],
  },
  {
    id: 'trie',
    name: 'Trie',
    category: 'Prefix Tree',
    description:
      'Organize technical skills in a character-based tree for efficient searching.',
    source: 'Trie.h',
    complexity: 'O(L) exact search',
    application: 'Skill dictionary lookup',
    operations: [
      'Character insertion',
      'Node traversal',
      'Exact searching',
      'Prefix searching',
      'Skill suggestions',
    ],
  },
]

function AlgorithmIcon({
  algorithm,
}: {
  algorithm: AlgorithmId
}) {
  return (
    <svg
      width="30"
      height="30"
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

function DSAExplorer() {
  const [activeAlgorithm, setActiveAlgorithm] =
    useState<AlgorithmId>('heap')

  const selectedAlgorithm =
    algorithms.find(
      (algorithm) =>
        algorithm.id === activeAlgorithm
    ) ?? algorithms[0]

  return (
    <div className="dsa-explorer">

      {/* INTRODUCTION */}

      <section className="dsa-hero">

        <div className="dsa-hero-content">

          <span className="dsa-eyebrow">
            INTERACTIVE ALGORITHM LABORATORY
          </span>

          <h2>
            Explore the intelligence
            behind ResumeRank.
          </h2>

          <p>
            Visualize, experiment with, and
            understand the data structures
            and algorithms powering
            intelligent candidate evaluation.
          </p>

          <div className="dsa-hero-tags">
            <span>4 Core Algorithms</span>
            <span>C++17 Logic</span>
            <span>Interactive Learning</span>
          </div>

        </div>

        <div
          className="dsa-hero-decoration"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 260 200"
            fill="none"
          >
            <g
              stroke="currentColor"
              strokeWidth="2"
              opacity="0.6"
            >
              <path d="M130 30L65 90" />
              <path d="M130 30L195 90" />
              <path d="M65 90L30 160" />
              <path d="M65 90L100 160" />
              <path d="M195 90L160 160" />
              <path d="M195 90L230 160" />
            </g>

            {[
              [130, 30],
              [65, 90],
              [195, 90],
              [30, 160],
              [100, 160],
              [160, 160],
              [230, 160],
            ].map(([x, y], index) => (
              <g key={index}>
                <circle
                  cx={x}
                  cy={y}
                  r="19"
                  fill="currentColor"
                  opacity="0.15"
                />
                <circle
                  cx={x}
                  cy={y}
                  r="11"
                  fill="currentColor"
                  opacity="0.8"
                />
              </g>
            ))}
          </svg>
        </div>

      </section>

      {/* ALGORITHM SELECTION */}

      <section className="dsa-selection">

        <div className="dsa-section-heading">

          <span className="dsa-section-label">
            ALGORITHM COLLECTION
          </span>

          <h2>Select an Algorithm</h2>

          <p>
            Choose a data structure or algorithm
            to explore its implementation.
          </p>

        </div>

        <div
          className="dsa-algorithm-grid"
          role="group"
          aria-label="Select an algorithm"
        >

          {algorithms.map((algorithm) => (
            <button
              key={algorithm.id}
              type="button"
              aria-pressed={
                activeAlgorithm === algorithm.id
              }
              className={[
                'dsa-algorithm-card',
                `dsa-theme-${algorithm.id}`,
                activeAlgorithm === algorithm.id
                  ? 'dsa-card-active'
                  : '',
              ].join(' ')}
              onClick={() =>
                setActiveAlgorithm(algorithm.id)
              }
            >

              <div className="dsa-card-top">

                <div className="dsa-algorithm-icon">
                  <AlgorithmIcon
                    algorithm={algorithm.id}
                  />
                </div>

                {activeAlgorithm ===
                  algorithm.id && (
                  <span className="dsa-selected-label">
                    Selected
                  </span>
                )}

              </div>

              <span className="dsa-category">
                {algorithm.category}
              </span>

              <h3>{algorithm.name}</h3>

              <p>{algorithm.description}</p>

              <div className="dsa-card-footer">
                <span>{algorithm.source}</span>
                <span aria-hidden="true">→</span>
              </div>

            </button>
          ))}

        </div>

      </section>

      {/* ALGORITHM WORKSPACE */}

      <section
        className={
          `dsa-workspace dsa-theme-${activeAlgorithm}`
        }
        aria-label={
          `${selectedAlgorithm.name} workspace`
        }
      >

        <div className="dsa-workspace-header">

          <div className="dsa-workspace-title">

            <div className="dsa-algorithm-icon">
              <AlgorithmIcon
                algorithm={activeAlgorithm}
              />
            </div>

            <div>

              <span className="dsa-section-label">
                ALGORITHM WORKSPACE
              </span>

              <h2>{selectedAlgorithm.name}</h2>

              <p>{selectedAlgorithm.category}</p>

            </div>

          </div>

          <span className="dsa-source-label">
            {selectedAlgorithm.source}
          </span>

        </div>

        <div className="dsa-metrics-grid">

          <div className="dsa-metric">
            <span>Application in ResumeRank</span>
            <strong>
              {selectedAlgorithm.application}
            </strong>
          </div>

          <div className="dsa-metric">
            <span>Key Time Complexity</span>
            <strong>
              {selectedAlgorithm.complexity}
            </strong>
          </div>

          <div className="dsa-metric">
            <span>Implementation</span>
            <strong>Custom C++17</strong>
          </div>

        </div>

        {activeAlgorithm === 'heap' ? (
          <MaxHeapVisualizer />
        ) : activeAlgorithm === 'merge' ? (
          <MergeSortVisualizer />
        ) : activeAlgorithm === 'hash' ? (
          <HashTableVisualizer />
        ) : (
          <TrieVisualizer />
        )}

      </section>

      {/* ALGORITHM COMPLEXITY ANALYSIS */}

      <ComplexityComparison />

      {/* EDUCATIONAL NOTICE */}

      <section className="dsa-information">

        <div
          className="dsa-information-icon"
          aria-hidden="true"
        >
          i
        </div>

        <div>

          <h3>Educational Simulation Environment</h3>

          <p>
            The DSA Explorer demonstrates the
            algorithm logic used by ResumeRank.
            Its simulations are independent of
            production ranking sessions and do
            not modify saved candidate records,
            recruitment results, or database data.
          </p>

        </div>

      </section>

    </div>
  )
}

export default DSAExplorer
