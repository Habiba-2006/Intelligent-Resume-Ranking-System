import { useEffect, useState } from 'react'

export function usePlayback(totalSteps: number) {
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)

  const lastStep = Math.max(0, totalSteps - 1)

  const safeStep = Math.min(
    currentStep,
    lastStep
  )

  const isComplete = safeStep >= lastStep

  // Reset playback when the trace length changes.
  useEffect(() => {
    setCurrentStep(0)
    setIsPlaying(false)
  }, [totalSteps])

  // Automatic playback.
  useEffect(() => {
    if (!isPlaying || isComplete) {
      return
    }

    const timer = window.setTimeout(() => {
      setCurrentStep(
        Math.min(safeStep + 1, lastStep)
      )
    }, 1000 / speed)

    return () => {
      window.clearTimeout(timer)
    }
  }, [
    isPlaying,
    isComplete,
    safeStep,
    lastStep,
    speed,
  ])

  // Stop automatically at the final step.
  useEffect(() => {
    if (isComplete) {
      setIsPlaying(false)
    }
  }, [isComplete])

  function play() {
    if (totalSteps <= 1) {
      return
    }

    if (isComplete) {
      setCurrentStep(0)
    }

    setIsPlaying(true)
  }

  function pause() {
    setIsPlaying(false)
  }

  function togglePlayback() {
    if (isPlaying) {
      pause()
    } else {
      play()
    }
  }

  function next() {
    pause()

    setCurrentStep((previous) =>
      Math.min(previous + 1, lastStep)
    )
  }

  function previous() {
    pause()

    setCurrentStep((previous) =>
      Math.max(previous - 1, 0)
    )
  }

  function reset() {
    pause()
    setCurrentStep(0)
  }

  function finish() {
    pause()
    setCurrentStep(lastStep)
  }

  function goToStep(step: number) {
    if (!Number.isFinite(step)) {
      return
    }

    pause()

    setCurrentStep(
      Math.min(
        Math.max(Math.trunc(step), 0),
        lastStep
      )
    )
  }

  function changeSpeed(value: number) {
    if ([0.5, 1, 1.5, 2, 3].includes(value)) {
      setSpeed(value)
    }
  }

  return {
    currentStep: safeStep,
    totalSteps,
    isPlaying,
    isComplete,
    speed,
    play,
    pause,
    togglePlayback,
    next,
    previous,
    reset,
    finish,
    goToStep,
    changeSpeed,
  }
}

export type PlaybackController =
  ReturnType<typeof usePlayback>