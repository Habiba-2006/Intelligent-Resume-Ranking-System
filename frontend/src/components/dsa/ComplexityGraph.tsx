import { useMemo, useState } from 'react'

import {
  GROWTH_FUNCTIONS,
  MIN_COMPLEXITY_INPUT,
  MAX_COMPLEXITY_INPUT,
  DEFAULT_COMPLEXITY_INPUT,
  generateGrowthSeries,
  createGrowthPoint,
  formatGrowthValue,
} from '../../algorithms/complexity'

import type {
  GrowthFunctionId,
} from '../../algorithms/complexity'

// ==========================================
// GRAPH CONFIGURATION
// ==========================================

type GraphScale = 'linear' | 'logarithmic'

const GRAPH_WIDTH = 900
const GRAPH_HEIGHT = 380

const MARGIN = {
  top: 24,
  right: 28,
  bottom: 58,
  left: 88,
}

const PLOT_WIDTH =
  GRAPH_WIDTH - MARGIN.left - MARGIN.right

const PLOT_HEIGHT =
  GRAPH_HEIGHT - MARGIN.top - MARGIN.bottom

const ALL_FUNCTIONS: GrowthFunctionId[] =
  GROWTH_FUNCTIONS.map(item => item.id)

// ==========================================
// GRAPH UTILITIES
// ==========================================

function createTicks(
  maximum: number,
  count: number
): number[] {

  return Array.from(
    { length: count + 1 },
    (_, index) =>
      (maximum * index) / count
  )
}

function formatAxisValue(
  value: number
): string {

  return new Intl.NumberFormat(
    'en-US',
    {
      notation: 'compact',
      maximumFractionDigits: 2,
    }
  ).format(value)
}

function transformValue(
  value: number,
  scale: GraphScale
): number {

  return scale === 'logarithmic'
    ? Math.log10(1 + value)
    : value
}

function inverseTransform(
  value: number,
  scale: GraphScale
): number {

  return scale === 'logarithmic'
    ? Math.pow(10, value) - 1
    : value
}

// ==========================================
// MAIN COMPONENT
// ==========================================

function ComplexityGraph() {

  const [inputSize, setInputSize] =
    useState(DEFAULT_COMPLEXITY_INPUT)

  const [scale, setScale] =
    useState<GraphScale>('logarithmic')

  const [
    visibleFunctions,
    setVisibleFunctions,
  ] = useState<GrowthFunctionId[]>(
    [...ALL_FUNCTIONS]
  )

  // ========================================
  // CALCULATE GRAPH DATA
  // ========================================

  const series = useMemo(
    () => generateGrowthSeries(inputSize),
    [inputSize]
  )

  const currentPoint = useMemo(
    () => createGrowthPoint(inputSize),
    [inputSize]
  )

  const activeFunctions =
    GROWTH_FUNCTIONS.filter(
      item => visibleFunctions.includes(item.id)
    )

  const maximumValue = Math.max(
    1,
    ...activeFunctions.map(
      item => currentPoint[item.id]
    )
  )

  const transformedMaximum =
    transformValue(maximumValue, scale)

  const xTicks = Array.from(
    new Set(
      Array.from(
        { length: 6 },
        (_, index) =>
          Math.round(
            1 + ((inputSize - 1) * index) / 5
          )
      )
    )
  )

  const yTicks = createTicks(
    transformedMaximum,
    5
  )

  // ========================================
  // COORDINATE CALCULATIONS
  // ========================================

  function getX(value: number): number {

    if (inputSize === 1) {
      return MARGIN.left
    }

    return (
      MARGIN.left +
      (
        (value - 1) /
        (inputSize - 1)
      ) * PLOT_WIDTH
    )
  }

  function getY(value: number): number {

    const transformed =
      transformValue(value, scale)

    return (
      MARGIN.top +
      PLOT_HEIGHT -
      (
        transformed /
        transformedMaximum
      ) * PLOT_HEIGHT
    )
  }

  function createPath(
    id: GrowthFunctionId
  ): string {

    return series.map(
      (point, index) => {

        const x = getX(point.inputSize)

        const y = getY(point[id])

        return `${
          index === 0 ? 'M' : 'L'
        } ${x.toFixed(2)} ${y.toFixed(2)}`
      }
    ).join(' ')
  }

  // ========================================
  // USER INTERACTIONS
  // ========================================

  function toggleFunction(
    id: GrowthFunctionId
  ) {

    setVisibleFunctions(previous => {

      if (previous.includes(id)) {

        // Keep at least one curve visible.
        if (previous.length === 1) {
          return previous
        }

        return previous.filter(
          item => item !== id
        )
      }

      return [...previous, id]
    })
  }

  function updateInput(value: number) {

    if (!Number.isFinite(value)) {
      return
    }

    setInputSize(
      Math.min(
        MAX_COMPLEXITY_INPUT,
        Math.max(
          MIN_COMPLEXITY_INPUT,
          Math.round(value)
        )
      )
    )
  }

  function resetGraph() {

    setInputSize(DEFAULT_COMPLEXITY_INPUT)

    setScale('logarithmic')

    setVisibleFunctions(
      [...ALL_FUNCTIONS]
    )
  }

  // ========================================
  // RENDER COMPONENT
  // ========================================

  return (
    <section
      className="complexity-graph"
      aria-label="Theoretical complexity growth graph"
    >

      {/* GRAPH HEADER */}

      <div className="complexity-graph-header">

        <div>

          <span className="complexity-eyebrow">
            INTERACTIVE GROWTH ANALYSIS
          </span>

          <h3>Theoretical Growth Comparison</h3>

          <p>
            Explore how different complexity
            functions grow as input size increases.
          </p>

        </div>

        <button
          type="button"
          className="complexity-reset-button"
          onClick={resetGraph}
        >
          Reset Graph
        </button>

      </div>

      {/* GRAPH CONTROLS */}

      <div className="complexity-graph-controls">

        <div className="complexity-input-control">

          <div className="complexity-input-heading">

            <label htmlFor="complexity-input-size">
              Input Size (n)
            </label>

            <output
              htmlFor="complexity-input-size"
              className="complexity-input-value"
            >
              {formatGrowthValue(inputSize)}
            </output>

          </div>

          <input
            id="complexity-input-size"
            type="range"
            min={MIN_COMPLEXITY_INPUT}
            max={MAX_COMPLEXITY_INPUT}
            step={1}
            value={inputSize}
            onChange={event =>
              updateInput(
                Number(event.target.value)
              )
            }
          />

          <div className="complexity-range-labels">
            <span>1</span>
            <span>250</span>
            <span>500</span>
            <span>750</span>
            <span>1,000</span>
          </div>

          <div className="complexity-presets">

            {[10, 50, 100, 500, 1000].map(
              value => (

                <button
                  key={value}
                  type="button"
                  className={[
                    'complexity-preset-button',
                    inputSize === value
                      ? 'complexity-preset-active'
                      : '',
                  ].join(' ')}
                  aria-pressed={inputSize === value}
                  onClick={() => updateInput(value)}
                >
                  {formatGrowthValue(value)}
                </button>
              )
            )}

          </div>

        </div>

        {/* SCALE SELECTOR */}

        <div className="complexity-scale-control">

          <span className="complexity-control-label">
            Vertical Axis Scale
          </span>

          <div
            className="complexity-scale-options"
            role="group"
            aria-label="Graph scale"
          >

            <button
              type="button"
              aria-pressed={scale === 'linear'}
              className={
                scale === 'linear'
                  ? 'complexity-scale-active'
                  : ''
              }
              onClick={() => setScale('linear')}
            >
              Linear
            </button>

            <button
              type="button"
              aria-pressed={scale === 'logarithmic'}
              className={
                scale === 'logarithmic'
                  ? 'complexity-scale-active'
                  : ''
              }
              onClick={() =>
                setScale('logarithmic')
              }
            >
              Logarithmic
            </button>

          </div>

          <p>
            {scale === 'logarithmic'
              ? 'Logarithmic scaling makes smaller growth functions easier to compare.'
              : 'Linear scaling displays values in direct proportion to their magnitude.'}
          </p>

        </div>

      </div>

      {/* CURVE VISIBILITY CONTROLS */}

      <div
        className="complexity-graph-legend"
        role="group"
        aria-label="Visible complexity functions"
      >

        {GROWTH_FUNCTIONS.map(item => {

          const isVisible =
            visibleFunctions.includes(item.id)

          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isVisible}
              disabled={
                isVisible &&
                visibleFunctions.length === 1
              }
              className={[
                'complexity-legend-button',
                isVisible
                  ? 'complexity-legend-active'
                  : '',
              ].join(' ')}
              onClick={() =>
                toggleFunction(item.id)
              }
              title={item.description}
            >

              <span
                className="complexity-legend-dot"
                style={{
                  backgroundColor: item.color,
                }}
                aria-hidden="true"
              />

              <span>{item.notation}</span>

            </button>
          )
        })}

      </div>

      {/* SVG GRAPH */}

      <div
        className="complexity-chart-scroll"
        role="region"
        aria-label="Complexity growth chart"
        tabIndex={0}
      >

        <svg
          className="complexity-chart-svg"
          viewBox={
            `0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`
          }
          role="img"
          aria-label={
            `Theoretical complexity curves from input size 1 to ${inputSize}, using ${scale} scaling`
          }
          style={{
            width: '100%',
            minWidth: '540px',
            height: 'auto',
            display: 'block',
          }}
        >

          <title>
            Theoretical algorithm complexity growth
          </title>

          <desc>
            Mathematical growth functions for
            constant, logarithmic, linear,
            linearithmic and quadratic complexity.
            These values are not execution times.
          </desc>

          {/* HORIZONTAL GRID LINES */}

          {yTicks.map((tick, index) => {

            const y =
              MARGIN.top +
              PLOT_HEIGHT -
              (
                tick /
                transformedMaximum
              ) * PLOT_HEIGHT

            const originalValue =
              inverseTransform(tick, scale)

            return (
              <g key={`y-${index}`}>

                <line
                  x1={MARGIN.left}
                  y1={y}
                  x2={
                    GRAPH_WIDTH - MARGIN.right
                  }
                  y2={y}
                  stroke="currentColor"
                  opacity={0.12}
                  strokeDasharray="5 5"
                />

                <text
                  x={MARGIN.left - 12}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="12"
                  fill="currentColor"
                >
                  {formatAxisValue(originalValue)}
                </text>

              </g>
            )
          })}

          {/* VERTICAL GRID LINES */}

          {xTicks.map(tick => (

            <g key={`x-${tick}`}>

              <line
                x1={getX(tick)}
                y1={MARGIN.top}
                x2={getX(tick)}
                y2={
                  MARGIN.top + PLOT_HEIGHT
                }
                stroke="currentColor"
                opacity={0.08}
              />

              <text
                x={getX(tick)}
                y={
                  MARGIN.top + PLOT_HEIGHT + 22
                }
                textAnchor="middle"
                fontSize="12"
                fill="currentColor"
              >
                {formatGrowthValue(tick)}
              </text>

            </g>
          ))}

          {/* X AXIS */}

          <line
            x1={MARGIN.left}
            y1={MARGIN.top + PLOT_HEIGHT}
            x2={GRAPH_WIDTH - MARGIN.right}
            y2={MARGIN.top + PLOT_HEIGHT}
            stroke="currentColor"
            strokeWidth={1.4}
            opacity={0.5}
          />

          {/* Y AXIS */}

          <line
            x1={MARGIN.left}
            y1={MARGIN.top}
            x2={MARGIN.left}
            y2={MARGIN.top + PLOT_HEIGHT}
            stroke="currentColor"
            strokeWidth={1.4}
            opacity={0.5}
          />

          {/* COMPLEXITY CURVES */}

          {activeFunctions.map(item => (

            <g key={item.id}>

              <path
                className="complexity-growth-curve"
                data-function={item.id}
                d={createPath(item.id)}
                fill="none"
                stroke={item.color}
                strokeWidth={2.8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              <circle
                cx={getX(inputSize)}
                cy={getY(currentPoint[item.id])}
                r={4.5}
                fill={item.color}
              >
                <title>
                  {item.notation}: {
                    formatGrowthValue(
                      currentPoint[item.id]
                    )
                  }
                </title>
              </circle>

            </g>
          ))}

          {/* X AXIS LABEL */}

          <text
            x={
              MARGIN.left + PLOT_WIDTH / 2
            }
            y={GRAPH_HEIGHT - 10}
            textAnchor="middle"
            fontSize="13"
            fontWeight="600"
            fill="currentColor"
          >
            Input Size (n)
          </text>

          {/* Y AXIS LABEL */}

          <text
            x={20}
            y={
              MARGIN.top + PLOT_HEIGHT / 2
            }
            transform={
              `rotate(-90 20 ${
                MARGIN.top + PLOT_HEIGHT / 2
              })`
            }
            textAnchor="middle"
            fontSize="13"
            fontWeight="600"
            fill="currentColor"
          >
            {scale === 'logarithmic'
              ? 'Growth Value (log scale)'
              : 'Growth Value'}
          </text>

        </svg>

      </div>

      {/* CURRENT INPUT VALUES */}

      <div className="complexity-values-heading">

        <h4>
          Growth Values at n = {
            formatGrowthValue(inputSize)
          }
        </h4>

        <span>Theoretical values</span>

      </div>

      <div
        className="complexity-growth-values"
        role="group" aria-label="Calculated complexity growth values"
      >

        {GROWTH_FUNCTIONS.map(item => {

          const isVisible =
            visibleFunctions.includes(item.id)

          return (
            <div
              key={item.id}
              className={[
                'complexity-growth-card',
                !isVisible
                  ? 'complexity-growth-hidden'
                  : '',
              ].join(' ')}
              style={{
                borderTopColor: item.color,
              }}
            >

              <span
                className="complexity-growth-notation"
                style={{
                  color: item.color,
                }}
              >
                {item.notation}
              </span>

              <strong
                className="complexity-growth-value"
                data-function={item.id}
              >
                {formatGrowthValue(
                  currentPoint[item.id]
                )}
              </strong>

              <span className="complexity-growth-name">
                {item.name}
              </span>

              <small>
                {isVisible
                  ? 'Visible on graph'
                  : 'Hidden from graph'}
              </small>

            </div>
          )
        })}

      </div>

      {/* EDUCATIONAL NOTICE */}

      <div className="complexity-graph-notice">

        <strong>
          Theoretical comparison, not a benchmark
        </strong>

        <p>
          These curves represent mathematical
          growth functions with unit coefficients.
          They do not represent measured execution
          times, exact instruction counts or the
          overall performance of ResumeRank.
          Different algorithms may also use
          different definitions of input size.
        </p>

      </div>

    </section>
  )
}

export default ComplexityGraph
