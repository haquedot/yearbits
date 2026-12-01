"use client"

import * as React from "react"
import { useReducedMotion } from "framer-motion"

import { MOTION_TIMING } from "@/config/motion"

export interface UseStoryPlayerOptions {
  totalScenes: number
  autoplayIntervalMs?: number
  externalPause?: boolean
  startAtIntro?: boolean
}

export interface StoryPlayerController {
  activeIndex: number
  isPlaying: boolean
  isManualPause: boolean
  hasStarted: boolean
  sceneProgress: number
  isReducedMotion: boolean
  isFirst: boolean
  isLast: boolean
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
  externalPause = false,
  startAtIntro = true,
}: UseStoryPlayerOptions): StoryPlayerController {
  const prefersReducedMotion = Boolean(useReducedMotion())
  const safeTotal = Math.max(1, totalScenes)

  const [rawActiveIndex, setActiveIndex] = React.useState(0)
  const [hasStarted, setHasStarted] = React.useState(!startAtIntro)
  const [isPlaying, setIsPlaying] = React.useState(false)
  const [isManualPause, setIsManualPause] = React.useState(false)
  const [isDocumentHidden, setIsDocumentHidden] = React.useState(false)
  const [sceneProgress, setSceneProgress] = React.useState(0)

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
  const effectivePlaying =
    hasStarted &&
    isPlaying &&
    !isManualPause &&
    !externalPause &&
    !isDocumentHidden &&
    !isLast

  React.useEffect(() => {
    if (!effectivePlaying) {
      return
    }

    const startTime = Date.now()

    const progressTimer = window.setInterval(() => {
      const elapsed = Date.now() - startTime
      setSceneProgress(Math.min(1, elapsed / autoplayIntervalMs))
    }, 100)

    const advanceTimer = window.setTimeout(() => {
      setActiveIndex((current) => {
        const nextIdx = clampIndex(current + 1, safeTotal)
        if (nextIdx >= safeTotal - 1) {
          setIsPlaying(false)
        }
        return nextIdx
      })
      setSceneProgress(0)
    }, autoplayIntervalMs)

    return () => {
      window.clearInterval(progressTimer)
      window.clearTimeout(advanceTimer)
    }
  }, [activeIndex, autoplayIntervalMs, effectivePlaying, safeTotal])

  const start = React.useCallback(() => {
    const nextIdx = safeTotal > 1 ? 1 : 0
    setHasStarted(true)
    setActiveIndex(nextIdx)
    setSceneProgress(0)
    setIsManualPause(false)
    // Reduced-motion mode disables autoplay by default on explicit Start
    setIsPlaying(!prefersReducedMotion && nextIdx < safeTotal - 1)
  }, [prefersReducedMotion, safeTotal])

  const goTo = React.useCallback(
    (index: number) => {
      const target = clampIndex(index, safeTotal)
      setHasStarted(target > 0 || !startAtIntro)
      setActiveIndex(target)
      setSceneProgress(0)
      if (target >= safeTotal - 1) {
        setIsPlaying(false)
      }
    },
    [safeTotal, startAtIntro]
  )

  const next = React.useCallback(() => {
    if (!hasStarted && safeTotal > 1 && activeIndex === 0) {
      start()
      return
    }
    const target = clampIndex(activeIndex + 1, safeTotal)
    setActiveIndex(target)
    setSceneProgress(0)
    if (target >= safeTotal - 1) {
      setIsPlaying(false)
    }
  }, [activeIndex, hasStarted, safeTotal, start])

  const prev = React.useCallback(() => {
    const target = clampIndex(activeIndex - 1, safeTotal)
    setActiveIndex(target)
    setSceneProgress(0)
    if (target === 0 && startAtIntro) {
      setHasStarted(false)
      setIsPlaying(false)
    }
  }, [activeIndex, safeTotal, startAtIntro])

  const pause = React.useCallback(() => {
    setIsManualPause(true)
    setIsPlaying(false)
  }, [])

  const resume = React.useCallback(() => {
    if (!hasStarted) {
      start()
      return
    }
    setIsManualPause(false)
    if (!isLast) {
      setIsPlaying(true)
    }
  }, [hasStarted, isLast, start])

  const togglePlayPause = React.useCallback(() => {
    if (!hasStarted) {
      start()
      return
    }
    if (isPlaying && !isManualPause) {
      pause()
    } else {
      resume()
    }
  }, [hasStarted, isManualPause, isPlaying, pause, resume, start])

  const replay = React.useCallback(() => {
    const startIdx = safeTotal > 1 ? 1 : 0
    setHasStarted(true)
    setActiveIndex(startIdx)
    setSceneProgress(0)
    setIsManualPause(false)
    setIsPlaying(!prefersReducedMotion && startIdx < safeTotal - 1)
  }, [prefersReducedMotion, safeTotal])

  return {
    activeIndex,
    isPlaying: effectivePlaying,
    isManualPause,
    hasStarted,
    sceneProgress,
    isReducedMotion: prefersReducedMotion,
    isFirst,
    isLast,
    start,
    next,
    prev,
    goTo,
    pause,
    resume,
    togglePlayPause,
    replay,
  }
}

