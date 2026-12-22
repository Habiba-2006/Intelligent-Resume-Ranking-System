import { useMemo } from 'react'

import type {
  TrieNode,
} from '../../algorithms/trie'

// ==========================================
// CONFIGURATION
// ==========================================

const NODE_RADIUS = 20

const HORIZONTAL_GAP = 76
const VERTICAL_GAP = 86

const HORIZONTAL_PADDING = 48
const VERTICAL_PADDING = 48

const MIN_WIDTH = 320
const MIN_HEIGHT = 160

// ==========================================
// TYPES
// ==========================================

interface TrieTreeProps {
  nodes: TrieNode[]
  activeNodeId: number | null
  activePath: number[]
  selectedNodeId: number | null
  onSelectNode: (nodeId: number) => void
}

interface PositionedNode {
  node: TrieNode
  x: number
  y: number
}

interface TreeLayout {
  positions: PositionedNode[]
  width: number
  height: number
}

// ==========================================
// CHARACTER DISPLAY
// ==========================================

function displayCharacter(
  character: string
): string {
  if (character === '') return 'Root'
  if (character === ' ') return 'SP'
  if (character === '\t') return 'TAB'
  if (character === '\n') return 'LF'
  if (character === '\r') return 'CR'

  const ascii = character.charCodeAt(0)

  if (ascii < 32 || ascii === 127) {
    return `#${ascii}`
  }

  return character
}

// ==========================================
// TREE LAYOUT ALGORITHM
// ==========================================

function calculateTreeLayout(
  nodes: TrieNode[]
): TreeLayout {
  if (nodes.length === 0) {
    return {
      positions: [],
      width: MIN_WIDTH,
      height: MIN_HEIGHT,
    }
  }

  const nodeMap = new Map(
    nodes.map(node => [
      node.id,
      node,
    ])
  )

  const positions: PositionedNode[] = []

  let nextLeafPosition = 0
  let maxDepth = 0

  // Position leaf nodes from left to right.
  // Position each parent above its children.

  function positionNode(
    nodeId: number
  ): number {
    const node = nodeMap.get(nodeId)

    if (!node) {
      return 0
    }

    maxDepth = Math.max(
      maxDepth,
      node.depth
    )

    const childIds = Object.entries(
      node.children
    )
      .sort(
        ([first], [second]) =>
          Number(first) - Number(second)
      )
      .map(([, childId]) => childId)

    let x: number

    if (childIds.length === 0) {
      x =
        HORIZONTAL_PADDING +
        nextLeafPosition * HORIZONTAL_GAP

      nextLeafPosition++
    } else {
      const childPositions =
        childIds.map(positionNode)

      const first =
        childPositions[0]

      const last =
        childPositions[
          childPositions.length - 1
        ]

      x = (first + last) / 2
    }

    const y =
      VERTICAL_PADDING +
      node.depth * VERTICAL_GAP

    positions.push({
      node,
      x,
      y,
    })

    return x
  }

  positionNode(0)

  const naturalWidth =
    HORIZONTAL_PADDING * 2 +
    Math.max(
      0,
      nextLeafPosition - 1
    ) * HORIZONTAL_GAP

  const width = Math.max(
    MIN_WIDTH,
    naturalWidth
  )

  const height = Math.max(
    MIN_HEIGHT,
    VERTICAL_PADDING * 2 +
      maxDepth * VERTICAL_GAP
  )

  const horizontalOffset =
    (width - naturalWidth) / 2

  return {
    positions: positions.map(
      position => ({
        ...position,

        x:
          position.x +
          horizontalOffset,
      })
    ),

    width,
    height,
  }
}

// ==========================================
// MAIN TREE COMPONENT
// ==========================================

export default function TrieTree({
  nodes,
  activeNodeId,
  activePath,
  selectedNodeId,
  onSelectNode,
}: TrieTreeProps) {
  const layout = useMemo(
    () => calculateTreeLayout(nodes),
    [nodes]
  )

  const positionMap = useMemo(
    () =>
      new Map(
        layout.positions.map(
          position => [
            position.node.id,
            position,
          ]
        )
      ),

    [layout.positions]
  )

  const activePathSet = useMemo(
    () => new Set(activePath),
    [activePath]
  )

  const activeEdges = useMemo(() => {
    const edges = new Set<string>()

    for (
      let index = 1;
      index < activePath.length;
      index++
    ) {
      edges.add(
        `${activePath[index - 1]}-${activePath[index]}`
      )
    }

    return edges
  }, [activePath])

  const wordCount = nodes.filter(
    node => node.isEnd
  ).length

  return (
    <div className="trie-tree-container">

      {/* TREE SUMMARY */}

      <div className="trie-tree-summary">
        <span>
          {nodes.length} nodes
        </span>

        <span>
          {Math.max(0, nodes.length - 1)}
          {' edges'}
        </span>

        <span>
          {wordCount} complete words
        </span>
      </div>

      {/* SCROLLABLE TREE */}

      <div
        className="trie-tree-scroll"
        role="region"
        aria-label="Interactive Trie tree"
        tabIndex={0}
      >
        <svg
          className="trie-tree-svg"
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          role="group"
          aria-label="Trie character nodes and connections"
        >

          {/* PARENT-CHILD CONNECTIONS */}

          <g className="trie-tree-edges">
            {layout.positions.map(position => {
              const node = position.node

              if (node.parentId === null) {
                return null
              }

              const parent =
                positionMap.get(
                  node.parentId
                )

              if (!parent) {
                return null
              }

              const edgeKey =
                `${node.parentId}-${node.id}`

              const isActive =
                activeEdges.has(edgeKey)

              return (
                <line
                  key={edgeKey}

                  x1={parent.x}
                  y1={parent.y}

                  x2={position.x}
                  y2={position.y}

                  className={[
                    'trie-tree-edge',

                    isActive
                      ? 'trie-tree-edge-active'
                      : '',
                  ].join(' ')}
                />
              )
            })}
          </g>

          {/* CHARACTER NODES */}

          <g className="trie-tree-nodes">
            {layout.positions.map(position => {
              const node = position.node

              const isRoot =
                node.id === 0

              const isActive =
                activeNodeId === node.id

              const isOnPath =
                activePathSet.has(node.id)

              const isSelected =
                selectedNodeId === node.id

              const label = isRoot
                ? 'Root node'
                : `Node ${JSON.stringify(node.prefix)}${node.isEnd ? ', complete word' : ''}`

              const classes = [
                'trie-tree-node',

                isRoot
                  ? 'trie-tree-node-root'
                  : '',

                node.isEnd
                  ? 'trie-tree-node-terminal'
                  : '',

                isOnPath
                  ? 'trie-tree-node-path'
                  : '',

                isActive
                  ? 'trie-tree-node-active'
                  : '',

                isSelected
                  ? 'trie-tree-node-selected'
                  : '',
              ]

              return (
                <g
                  key={node.id}

                  className={classes.join(' ')}

                  transform={`translate(${position.x}, ${position.y})`}

                  role="button"

                  tabIndex={0}

                  aria-label={label}

                  aria-pressed={isSelected}

                  onClick={() =>
                    onSelectNode(node.id)
                  }

                  onKeyDown={event => {
                    if (
                      event.key === 'Enter' ||
                      event.key === ' '
                    ) {
                      event.preventDefault()

                      onSelectNode(node.id)
                    }
                  }}
                >
                  <title>
                    {isRoot
                      ? 'Trie root'
                      : JSON.stringify(node.prefix)}

                    {node.isEnd
                      ? ' — Complete word'
                      : ''}
                  </title>

                  {/* SELECTION RING */}

                  {isSelected && (
                    <circle
                      className="trie-node-selection-ring"
                      r={NODE_RADIUS + 6}
                    />
                  )}

                  {/* MAIN NODE CIRCLE */}

                  <circle
                    className="trie-node-circle"
                    r={
                      isRoot
                        ? NODE_RADIUS + 4
                        : NODE_RADIUS
                    }
                  />

                  {/* END-OF-WORD RING */}

                  {node.isEnd && (
                    <circle
                      className="trie-node-terminal-ring"
                      r={NODE_RADIUS - 4}
                    />
                  )}

                  {/* CHARACTER LABEL */}

                  <text
                    className="trie-node-character"
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {displayCharacter(
                      node.character
                    )}
                  </text>

                  {/* TERMINAL WORD INDICATOR */}

                  {node.isEnd && (
                    <text
                      className="trie-node-word-label"
                      y={NODE_RADIUS + 16}
                      textAnchor="middle"
                    >
                      END
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        </svg>
      </div>

      {/* TREE LEGEND */}

      <div className="trie-tree-legend">
        <span>
          <i className="trie-legend-normal" />
          Character node
        </span>

        <span>
          <i className="trie-legend-terminal" />
          Complete word
        </span>

        <span>
          <i className="trie-legend-path" />
          Traversal path
        </span>

        <span>
          <i className="trie-legend-active" />
          Active node
        </span>

        <span>
          <i className="trie-legend-selected" />
          Selected node
        </span>
      </div>

      <p className="trie-tree-help">
        Select any node to inspect its
        character, prefix, ASCII index,
        children and end-of-word status.
        Scroll inside the tree to explore
        larger dictionaries.
      </p>
    </div>
  )
}