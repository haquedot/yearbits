"use client"

import * as React from "react"
import { useReducedMotion } from "framer-motion"

import { MOTION_TIMING } from "@/config/motion"

const emptySubscribe = () => () => {}

export interface UseStoryPlayerOptions {
  totalScenes: number
  autoplayIntervalMs?: number
  sceneDurationsMs?: readonly number[]
  playOpeningScene?: boolean
  externalPause?: boolean
  startAtIntro?: boolean
  autoplayOnMount?: boolean
}

export interface StoryPlayerController {
  activeIndex: number
  isPlaying: boolean
  hasPlayback: boolean
  isManualPause: boolean
  hasStarted: boolean
  sceneProgress: number
  isReducedMotion: boolean
  isFirst: boolean
  isLast: boolean
  seekRevision: number
  getSceneElapsedMs: () => number
  start: () => void
  next: () => void
  prev: () => void
  goTo: (index: number) => void
  pause: () => void
  resume: () => void
  togglePlayPause: () => void
  replay: () => void
}

function clampIndex(index: number, totalScenes: number): number {
  if (totalScenes <= 0) {
    return 0
  }
  return Math.max(0, Math.min(index, totalScenes - 1))
}

/**
 * Coordinates provider-neutral story navigation, bounded autoplay timers,
 * hidden-tab pausing, modal-open pausing, and prefers-reduced-motion semantics.
 */
export function useStoryPlayer({
  totalScenes,
  autoplayIntervalMs = MOTION_TIMING.autoplayIntervalMs,
  sceneDurationsMs,
  playOpeningScene = false,
  externalPause = false,
  startAtIntro = true,
  autoplayOnMount = false,
}: UseStoryPlayerOptions): StoryPlayerController {
  const reducedMotionPreference = useReducedMotion()
  const prefersReducedMotion = React.useSyncExternalStore(
    emptySubscribe,
    () => Boolean(reducedMotionPreference),
    () => false
  )
  const safeTotal = Math.max(1, totalScenes)

  const [rawActiveIndex, setActiveIndex] = React.useState(0)
  const [hasStarted, setHasStarted] = React.useState(!startAtIntro)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [isManualPause, setIsManualPause] = React.useState(false)
  const [isDocumentHidden, setIsDocumentHidden] = React.useState(false)
  const [sceneProgress, setSceneProgress] = React.useState(0)
  const [restartKey, restartTimer] = React.useReducer(
    (key: number) => key + 1,
    0
  )
  const currentRun = React.useRef<{
    discarded: boolean
    elapsed: () => number
  } | null>(null)
  const elapsedBeforeRun = React.useRef(0)
  const getSceneElapsedMs = React.useCallback(() => {
    const run = currentRun.current
    return run && !run.discarded ? run.elapsed() : elapsedBeforeRun.current
  }, [])

  const activeIndex = clampIndex(rawActiveIndex, safeTotal)

  React.useEffect(() => {
    if (typeof document === "undefined") {
      return
    }
    const handleVisibility = () => {
      setIsDocumentHidden(document.hidden)
    }
    handleVisibility()
    document.addEventListener("visibilitychange", handleVisibility)
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility)
    }
  }, [])

  const isLast = activeIndex >= safeTotal - 1
  const isFirst = activeIndex <= 0
  const canPlay = playOpeningScene || !isLast
  const duration = sceneDurationsMs?.[activeIndex] ?? autoplayIntervalMs
  const effectivePlaying =
    hasStarted &&
    isPlaying &&
    !isManualPause &&
    !externalPause &&
    !isDocumentHidden &&
    canPlay

  React.useEffect(() => {
    if (!effectivePlaying) {
      return
    }

    const startedAt = Date.now()
    const initialElapsed = elapsedBeforeRun.current
    const elapsed = () =>
      Math.min(duration, initialElapsed + Date.now() - startedAt)
    const run = { discarded: false, elapsed }
    currentRun.current = run
    let completed = false

    const progressTimer = window.setInterval(() => {
      setSceneProgress(elapsed() / duration)
    }, 100)

    const advanceTimer = window.setTimeout(
      () => {
        completed = true
        currentRun.current = null
        elapsedBeforeRun.current = isLast ? duration : 0
        if (isLast) {
          setIsPlaying(false)
          setSceneProgress(1)
          return
        }
        const nextIndex = activeIndex + 1
        if (!playOpeningScene && nextIndex === safeTotal - 1)
          setIsPlaying(false)
        setActiveIndex(nextIndex)
        setSceneProgress(0)
      },
      Math.max(0, duration - initialElapsed)
    )

    return () => {
      window.clearInterval(progressTimer)
      window.clearTimeout(advanceTimer)
      if (!completed && playOpeningScene && !run.discarded) {
        elapsedBeforeRun.current = elapsed()
      }
      run.discarded = true
    }
  }, [
    activeIndex,
    duration,
    effectivePlaying,
    isLast,
    playOpeningScene,
    restartKey,
    safeTotal,
  ])

  const resetProgress = React.useCallback(() => {
    // Invalidate cleanup from the previous run when navigating or replaying.
    if (currentRun.current) currentRun.current.discarded = true
    elapsedBeforeRun.current = 0
    setSceneProgress(0)
    restartTimer()
  }, [])

  const start = React.useCallback(() => {
    const nextIdx = playOpeningScene || safeTotal <= 1 ? 0 : 1
    setHasStarted(true)
    setActiveIndex(nextIdx)
    resetProgress()
    setIsManualPause(false)
    // Reduced-motion mode disables autoplay by default on explicit Start
    setIsPlaying(
      !prefersReducedMotion && (playOpeningScene || nextIdx < safeTotal - 1)
    )
  }, [playOpeningScene, prefersReducedMotion, resetProgress, safeTotal])

  React.useEffect(() => {
    if (!autoplayOnMount || hasStarted || reducedMotionPreference) return
    const frame = window.requestAnimationFrame(start)
    return () => window.cancelAnimationFrame(frame)
  }, [autoplayOnMount, hasStarted, reducedMotionPreference, start])

  const goTo = React.useCallback(
    (index: number) => {
      const target = clampIndex(index, safeTotal)
      setHasStarted(
        target > 0 || !startAtIntro || (playOpeningScene && hasStarted)
      )
      setActiveIndex(target)
      resetProgress()
      if (!playOpeningScene && target >= safeTotal - 1) {
        setIsPlaying(false)
      }
    },
    [hasStarted, playOpeningScene, resetProgress, safeTotal, startAtIntro]
  )

  const next = React.useCallback(() => {
    if (
      !playOpeningScene &&
      !hasStarted &&
      safeTotal > 1 &&
      activeIndex === 0
    ) {
      start()
      return
    }
    const target = clampIndex(activeIndex + 1, safeTotal)
    if (target === activeIndex) return
    setHasStarted(true)
    setActiveIndex(target)
    resetProgress()
    if (!playOpeningScene && target >= safeTotal - 1) {
      setIsPlaying(false)
    }
  }, [
    activeIndex,
    hasStarted,
    playOpeningScene,
    resetProgress,
    safeTotal,
    start,
  ])

  const prev = React.useCallback(() => {
    const target = clampIndex(activeIndex - 1, safeTotal)
    if (target === activeIndex) return
    setActiveIndex(target)
    resetProgress()
    if (!playOpeningScene && target === 0 && startAtIntro) {
      setHasStarted(false)
      setIsPlaying(false)
    }
  }, [activeIndex, playOpeningScene, resetProgress, safeTotal, startAtIntro])

  const pause = React.useCallback(() => {
    if (playOpeningScene && isPlaying) {
      setSceneProgress(Math.min(1, getSceneElapsedMs() / duration))
    }
    setIsManualPause(true)
    setIsPlaying(false)
  }, [duration, getSceneElapsedMs, isPlaying, playOpeningScene])

  const resume = React.useCallback(() => {
    if (!hasStarted) {
      start()
      return
    }
    setIsManualPause(false)
    if (canPlay && sceneProgress < 1) {
      setIsPlaying(true)
    }
  }, [canPlay, hasStarted, sceneProgress, start])

  const togglePlayPause = React.useCallback(() => {
    if (!hasStarted) {
      start()
      if (playOpeningScene) setIsPlaying(true)
      return
    }
    if (isPlaying && !isManualPause) {
      pause()
    } else {
      resume()
    }
  }, [hasStarted, isManualPause, isPlaying, pause, playOpeningScene, resume, start])

  return {
    activeIndex,
    isPlaying: effectivePlaying,
    hasPlayback: isPlaying || sceneProgress > 0,
    isManualPause,
    hasStarted,
    sceneProgress,
    isReducedMotion: prefersReducedMotion,
    isFirst,
    isLast,
    seekRevision: restartKey,
    getSceneElapsedMs,
    start,
    next,
    prev,
    goTo,
    pause,
    resume,
    togglePlayPause,
    replay: start,
  }
}
