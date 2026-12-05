import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

let mockReducedMotion = false

vi.mock("framer-motion", async (importOriginal) => {
  const actual = await importOriginal<typeof import("framer-motion")>()
  return {
    ...actual,
    useReducedMotion: () => mockReducedMotion,
  }
})

import { useStoryPlayer } from "@/features/story-player/hooks/use-story-player"

describe("useStoryPlayer lifecycle & controls", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    mockReducedMotion = false
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    })
  })

  it("stays idle at intro until started, advances by interval, and stops at finale", () => {
    const { result, unmount } = renderHook(() =>
      useStoryPlayer({ totalScenes: 4, autoplayIntervalMs: 5000 })
    )

    expect(result.current.activeIndex).toBe(0)
    expect(result.current.hasStarted).toBe(false)
    expect(result.current.isPlaying).toBe(false)

    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(result.current.activeIndex).toBe(0)

    act(() => {
      result.current.start()
    })
    expect(result.current.hasStarted).toBe(true)
    expect(result.current.activeIndex).toBe(1)
    expect(result.current.isPlaying).toBe(true)

    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(result.current.activeIndex).toBe(2)
    expect(result.current.isPlaying).toBe(true)

    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(result.current.activeIndex).toBe(3)
    expect(result.current.isLast).toBe(true)
    expect(result.current.isPlaying).toBe(false)

    // Replay returns to scene 1 cleanly
    act(() => {
      result.current.replay()
    })
    expect(result.current.activeIndex).toBe(1)
    expect(result.current.isPlaying).toBe(true)

    unmount()
  })

  it("autoplays the cinematic opening and lets the center control pause and resume it", () => {
    const { result } = renderHook(() =>
      useStoryPlayer({ totalScenes: 3, playOpeningScene: true, autoplayOnMount: true })
    )
    act(() => vi.advanceTimersByTime(200))
    expect(result.current.activeIndex).toBe(0)
    expect(result.current.isPlaying).toBe(true)
    act(() => result.current.togglePlayPause())
    expect(result.current.isPlaying).toBe(false)
    act(() => vi.advanceTimersByTime(200))
    expect(result.current.isPlaying).toBe(false)
    act(() => result.current.togglePlayPause())
    expect(result.current.isPlaying).toBe(true)
  })

  it("pauses on hidden tab and external modal, and respects manual pause", () => {
    const { result } = renderHook(
      ({ externalPause }: { externalPause: boolean }) =>
        useStoryPlayer({
          totalScenes: 4,
          autoplayIntervalMs: 4000,
          externalPause,
        }),
      { initialProps: { externalPause: false } }
    )

    act(() => {
      result.current.start()
    })
    expect(result.current.isPlaying).toBe(true)

    // Hidden tab pauses timer automatically
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    })
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })
    expect(result.current.isPlaying).toBe(false)

    act(() => {
      vi.advanceTimersByTime(6000)
    })
    expect(result.current.activeIndex).toBe(1)

    // Visible tab resumes if not manually paused
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    })
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })
    expect(result.current.isPlaying).toBe(true)

    // Manual pause stays paused even after visibility or dialog changes
    act(() => {
      result.current.pause()
    })
    expect(result.current.isPlaying).toBe(false)
    expect(result.current.isManualPause).toBe(true)

    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    })
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => false,
    })
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })
    expect(result.current.isPlaying).toBe(false)
  })

  it("plays opening and departure on the cinematic timeline and preserves elapsed time when paused", () => {
    const { result } = renderHook(() =>
      useStoryPlayer({ totalScenes: 2, sceneDurationsMs: [5000, 3000], playOpeningScene: true })
    )

    act(() => result.current.start())
    expect(result.current.activeIndex).toBe(0)
    act(() => vi.advanceTimersByTime(2000))
    expect(result.current.sceneProgress).toBe(0.4)
    act(() => result.current.pause())
    act(() => vi.advanceTimersByTime(10_000))
    expect(result.current.activeIndex).toBe(0)
    act(() => result.current.resume())
    act(() => vi.advanceTimersByTime(3000))
    expect(result.current.activeIndex).toBe(1)
    expect(result.current.isPlaying).toBe(true)
    act(() => vi.advanceTimersByTime(3000))
    expect(result.current.sceneProgress).toBe(1)
    expect(result.current.isPlaying).toBe(false)
    act(() => result.current.replay())
    expect(result.current.activeIndex).toBe(0)
    expect(result.current.sceneProgress).toBe(0)
    expect(result.current.isPlaying).toBe(true)
  })

  it("disables autoplay by default when prefers-reduced-motion is active and clamps goTo", () => {
    mockReducedMotion = true
    const { result } = renderHook(() =>
      useStoryPlayer({ totalScenes: 3, autoplayIntervalMs: 3000 })
    )

    act(() => {
      result.current.start()
    })
    expect(result.current.isReducedMotion).toBe(true)
    expect(result.current.activeIndex).toBe(1)
    expect(result.current.isPlaying).toBe(false)

    act(() => {
      result.current.goTo(99)
    })
    expect(result.current.activeIndex).toBe(2)

    act(() => {
      result.current.goTo(-5)
    })
    expect(result.current.activeIndex).toBe(0)
  })
})

