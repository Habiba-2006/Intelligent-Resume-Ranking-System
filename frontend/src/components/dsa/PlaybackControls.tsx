import type {
  PlaybackController,
} from './usePlayback'

import './PlaybackControls.css'

interface PlaybackControlsProps {
  controller: PlaybackController
}

function PlaybackControls({
  controller,
}: PlaybackControlsProps) {
  const {
    currentStep,
    totalSteps,
    isPlaying,
    isComplete,
    speed,
    togglePlayback,
    next,
    previous,
    reset,
    finish,
    goToStep,
    changeSpeed,
  } = controller

  const hasSteps = totalSteps > 0

  const progress =
    totalSteps > 1
      ? (
          currentStep /
          (totalSteps - 1)
        ) * 100
      : hasSteps
        ? 100
        : 0

  return (
    <section
      className="dsa-playback"
      aria-label="Algorithm playback controls"
    >

      <div className="dsa-playback-heading">

        <div>
          <h4>Execution Controls</h4>

          <p>
            Control the algorithm step by step.
          </p>
        </div>

        <span className="dsa-step-counter">
          Step {hasSteps ? currentStep + 1 : 0}
          {' '}of {totalSteps}
        </span>

      </div>

      {/* TIMELINE */}

      <div className="dsa-timeline">

        <input
          type="range"
          min={0}
          max={Math.max(0, totalSteps - 1)}
          step={1}
          value={currentStep}
          disabled={totalSteps <= 1}
          aria-label="Algorithm execution step"
          onChange={(event) =>
            goToStep(Number(event.target.value))
          }
          style={{
            background: `linear-gradient(
              to right,
              var(--dsa-accent, #4f46e5) 0%,
              var(--dsa-accent, #4f46e5) ${progress}%,
              #e2e8f0 ${progress}%,
              #e2e8f0 100%
            )`,
          }}
        />

        <div className="dsa-timeline-labels">
          <span>Start</span>
          <span>{Math.round(progress)}%</span>
          <span>Complete</span>
        </div>

      </div>

      {/* PLAYBACK BUTTONS */}

      <div className="dsa-playback-buttons">

        <button
          type="button"
          className="dsa-control-button"
          title="Restart execution"
          aria-label="Reset execution"
          disabled={!hasSteps}
          onClick={reset}
        >
          <span aria-hidden="true">↻</span>
          Reset
        </button>

        <button
          type="button"
          className="dsa-control-button"
          disabled={
            !hasSteps || currentStep === 0
          }
          onClick={previous}
        >
          <span aria-hidden="true">◀</span>
          Previous
        </button>

        <button
          type="button"
          className="dsa-control-button dsa-play-button"
          disabled={totalSteps <= 1}
          onClick={togglePlayback}
        >
          <span aria-hidden="true">
            {isPlaying ? 'Ⅱ' : '▶'}
          </span>

          {isPlaying
            ? 'Pause'
            : isComplete
              ? 'Replay'
              : 'Play'}
        </button>

        <button
          type="button"
          className="dsa-control-button"
          disabled={!hasSteps || isComplete}
          onClick={next}
        >
          Next
          <span aria-hidden="true">▶</span>
        </button>

        <button
          type="button"
          className="dsa-control-button"
          disabled={!hasSteps || isComplete}
          onClick={finish}
        >
          <span aria-hidden="true">▶|</span>
          Finish
        </button>

      </div>

      {/* SPEED AND STATUS */}

      <div className="dsa-playback-footer">

        <div className="dsa-speed-control">

          <label>
            Playback speed

            <select
              value={speed}
              onChange={(event) =>
                changeSpeed(
                  Number(event.target.value)
                )
              }
            >
              <option value={0.5}>0.5×</option>
              <option value={1}>1×</option>
              <option value={1.5}>1.5×</option>
              <option value={2}>2×</option>
              <option value={3}>3×</option>
            </select>

          </label>

        </div>

        <div
          className={[
            'dsa-playback-status',
            hasSteps && isComplete
              ? 'dsa-playback-complete'
              : isPlaying
                ? 'dsa-playback-running'
                : 'dsa-playback-paused',
          ].join(' ')}
          role="status"
        >

          <span
            className="dsa-playback-dot"
            aria-hidden="true"
          />

          {!hasSteps
            ? 'No execution loaded'
            : isComplete
              ? 'Execution complete'
              : isPlaying
                ? 'Running'
                : currentStep === 0
                  ? 'Ready to start'
                  : 'Paused'}

        </div>

      </div>

    </section>
  )
}

export default PlaybackControls
